"""Pantalla Live: QR protegido y WebSocket con difusión en tiempo real."""

import pytest
from starlette.testclient import TestClient
from starlette.websockets import WebSocketDisconnect

from app.main import app


async def test_qr_requires_live_token(client, make_event):
    fx = await make_event()
    bad = await client.get(f"/api/v1/live/{fx.event.id}/qr.svg", headers={"X-Live-Token": "x"})
    assert bad.status_code == 401
    ok = await client.get(
        f"/api/v1/live/{fx.event.id}/qr.svg", headers={"X-Live-Token": fx.live_token}
    )
    assert ok.status_code == 200
    assert ok.headers["content-type"].startswith("image/svg+xml")
    assert b"<svg" in ok.content
    png = await client.get(
        f"/api/v1/live/{fx.event.id}/qr.png", headers={"X-Live-Token": fx.live_token}
    )
    assert png.content[:8] == b"\x89PNG\r\n\x1a\n"


async def test_websocket_rejects_bad_token(make_event):
    fx = await make_event()
    with TestClient(app) as tc, tc.websocket_connect(f"/ws/live/{fx.event.id}") as ws:
        ws.send_json({"type": "auth", "token": "falso"})
        assert ws.receive_json()["type"] == "error"
        with pytest.raises(WebSocketDisconnect):
            ws.receive_json()


async def test_websocket_snapshot_and_live_updates(make_event):
    fx = await make_event(stats_threshold=5)
    with TestClient(app) as tc, tc.websocket_connect(f"/ws/live/{fx.event.id}") as ws:
        ws.send_json({"type": "auth", "token": fx.live_token})
        snapshot = ws.receive_json()
        assert snapshot["type"] == "snapshot"
        payload = snapshot["payload"]
        assert payload["participants"] == 0
        assert payload["join_url"] == f"https://demo.softlove.test/e/{fx.event.code}"
        assert payload["stats"][0]["ready"] is False

        joined = tc.post(
            f"/api/v1/public/events/{fx.event.code}/participants", json={"consent": True}
        )
        headers = {"X-Participant-Token": joined.json()["token"]}
        count = ws.receive_json()
        assert count == {**count, "type": "participants.count"}
        assert count["payload"]["participants"] == 1

        attempt_id = tc.post("/api/v1/participant/attempts", headers=headers).json()["id"]
        for q in fx.questions:
            tc.put(
                f"/api/v1/participant/attempts/{attempt_id}/responses/{q.id}",
                headers=headers,
                json={"option_id": str(q.options[0].id)},
            )
        assert (
            tc.post(
                f"/api/v1/participant/attempts/{attempt_id}/complete", headers=headers
            ).status_code
            == 200
        )

        notice = ws.receive_json()
        assert notice["type"] == "activity.notice"
        # El aviso es anónimo: no incluye ningún identificador.
        assert set(notice["payload"]) == {"message"}
        stats = ws.receive_json()
        assert stats["type"] == "stats.update"
        assert stats["payload"]["stats"][0]["needed"] == 4


async def test_admin_controls_reach_the_live_screen(make_event):
    from app.core.db import get_sessionmaker
    from app.core.security import hash_password
    from app.models import Administrator

    fx = await make_event()
    async with get_sessionmaker()() as session:
        session.add(Administrator(username="live-admin", password_hash=hash_password("clave")))
        await session.commit()
    with TestClient(app) as tc, tc.websocket_connect(f"/ws/live/{fx.event.id}") as ws:
        ws.send_json({"type": "auth", "token": fx.live_token})
        assert ws.receive_json()["type"] == "snapshot"
        login = tc.post(
            "/api/v1/admin/auth/login", json={"username": "live-admin", "password": "clave"}
        )
        admin = {"Authorization": f"Bearer {login.json()['access_token']}"}

        tc.post(
            f"/api/v1/admin/events/{fx.event.id}/status", headers=admin, json={"status": "paused"}
        )
        message = ws.receive_json()
        assert message["type"] == "event.status"
        assert message["payload"]["event"]["status"] == "paused"

        q = fx.questions[1]
        tc.post(
            f"/api/v1/admin/events/{fx.event.id}/live",
            headers=admin,
            json={"active_question_id": str(q.id)},
        )
        message = ws.receive_json()
        assert message["type"] == "question.active"
        assert message["payload"]["event"]["active_question_id"] == str(q.id)
        assert message["payload"]["event"]["live_screen"] == "question_results"

        tc.post(f"/api/v1/admin/events/{fx.event.id}/demo", headers=admin, json={"enabled": True})
        message = ws.receive_json()
        assert message["type"] == "demo.mode"
        assert message["payload"]["event"]["demo_mode"] is True
        assert message["payload"]["participants"] == 40
