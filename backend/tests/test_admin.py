"""Panel admin: autenticación, eventos, controles de Live, modo demo y borrado de datos."""

from datetime import date

import pytest
from sqlalchemy import func, select

from app.core.db import get_sessionmaker
from app.core.security import hash_password
from app.models import Administrator, Participant
from tests.conftest import join, play

ADMIN = "/api/v1/admin"


@pytest.fixture
async def admin_headers(client):
    async with get_sessionmaker()() as session:
        exists = await session.scalar(
            select(Administrator).where(Administrator.username == "prueba")
        )
        if exists is None:
            session.add(
                Administrator(username="prueba", password_hash=hash_password("clave-segura"))
            )
            await session.commit()
    resp = await client.post(
        f"{ADMIN}/auth/login", json={"username": "prueba", "password": "clave-segura"}
    )
    assert resp.status_code == 200, resp.text
    return {"Authorization": f"Bearer {resp.json()['access_token']}"}


async def test_login_rejects_wrong_password(client, admin_headers):
    resp = await client.post(f"{ADMIN}/auth/login", json={"username": "prueba", "password": "otra"})
    assert resp.status_code == 401
    assert resp.json()["error"]["code"] == "INVALID_CREDENTIALS"


async def test_everything_requires_a_valid_token(client, make_event):
    fx = await make_event()
    for path in ("/events", "/schools", f"/events/{fx.event.id}", f"/events/{fx.event.id}/stats"):
        assert (await client.get(ADMIN + path)).status_code == 401
        bad = {"Authorization": "Bearer no-es-un-token"}
        assert (await client.get(ADMIN + path, headers=bad)).status_code == 401


async def test_participant_token_is_not_an_admin_token(client, make_event):
    fx = await make_event()
    student = await join(client, fx.event.code)
    headers = {"Authorization": f"Bearer {student['X-Participant-Token']}"}
    assert (await client.get(f"{ADMIN}/events", headers=headers)).status_code == 401


async def test_create_school_and_event_with_config(client, make_event, admin_headers):
    await make_event()  # asegura que existan preguntas
    school = (
        await client.post(f"{ADMIN}/schools", headers=admin_headers, json={"name": "Colegio Nuevo"})
    ).json()
    resp = await client.post(
        f"{ADMIN}/events",
        headers=admin_headers,
        json={
            "school_id": school["id"],
            "name": "Feria de amistad",
            "event_date": date.today().isoformat(),
            "max_attempts": 3,
            "stats_threshold": 6,
        },
    )
    assert resp.status_code == 201, resp.text
    body = resp.json()
    assert body["status"] == "draft"
    assert body["code"].startswith("SL") and len(body["code"]) == 9
    assert "#k=" in body["live_url"]
    assert len(body["questions"]) == 10
    listed = (await client.get(f"{ADMIN}/events", headers=admin_headers)).json()
    assert any(e["id"] == body["id"] for e in listed)


async def test_threshold_can_never_be_below_five(client, make_event, admin_headers):
    fx = await make_event()
    resp = await client.patch(
        f"{ADMIN}/events/{fx.event.id}", headers=admin_headers, json={"stats_threshold": 4}
    )
    assert resp.status_code == 422
    ok = await client.patch(
        f"{ADMIN}/events/{fx.event.id}",
        headers=admin_headers,
        json={"stats_threshold": 5, "duo_enabled": False},
    )
    assert ok.json()["stats_threshold"] == 5 and ok.json()["duo_enabled"] is False


async def test_status_controls_participation(client, make_event, admin_headers):
    fx = await make_event()
    student = await join(client, fx.event.code)
    paused = await client.post(
        f"{ADMIN}/events/{fx.event.id}/status", headers=admin_headers, json={"status": "paused"}
    )
    assert paused.json()["status"] == "paused"
    blocked = await client.post("/api/v1/participant/attempts", headers=student)
    assert blocked.status_code == 409
    await client.post(
        f"{ADMIN}/events/{fx.event.id}/status", headers=admin_headers, json={"status": "active"}
    )
    assert (await client.post("/api/v1/participant/attempts", headers=student)).status_code == 201


async def test_live_controls(client, make_event, admin_headers):
    fx = await make_event()
    q = fx.questions[2]
    body = (
        await client.post(
            f"{ADMIN}/events/{fx.event.id}/live",
            headers=admin_headers,
            json={"active_question_id": str(q.id)},
        )
    ).json()
    assert body["active_question_id"] == str(q.id)
    assert body["live_screen"] == "question_results"
    body = (
        await client.post(
            f"{ADMIN}/events/{fx.event.id}/live",
            headers=admin_headers,
            json={"screen": "summary", "clear_active_question": True},
        )
    ).json()
    assert body["live_screen"] == "summary" and body["active_question_id"] is None


async def test_stats_apply_threshold_and_never_show_duos(client, make_event, admin_headers):
    fx = await make_event(stats_threshold=8)
    for _ in range(3):
        await play(client, await join(client, fx.event.code), fx.questions)
    stats = (await client.get(f"{ADMIN}/events/{fx.event.id}/stats", headers=admin_headers)).json()
    assert stats["participants"] == 3
    assert all(
        not q["ready"] and q["total"] is None and q["options"] == [] for q in stats["questions"]
    )
    assert stats["questions"][0]["needed"] == 5
    assert set(stats) == {
        "demo_mode",
        "threshold",
        "participants",
        "completed_attempts",
        "real_participants",
        "duos_completed",
        "questions",
    }


async def test_demo_mode_is_separate_and_marked(client, make_event, admin_headers):
    fx = await make_event()
    await play(client, await join(client, fx.event.code), fx.questions)
    on = await client.post(
        f"{ADMIN}/events/{fx.event.id}/demo", headers=admin_headers, json={"enabled": True}
    )
    assert on.json()["demo_mode"] is True
    stats = (await client.get(f"{ADMIN}/events/{fx.event.id}/stats", headers=admin_headers)).json()
    assert stats["demo_mode"] is True
    assert stats["participants"] == 40
    assert stats["real_participants"] == 1


async def test_delete_data_requires_the_code(client, make_event, admin_headers):
    fx = await make_event()
    await play(client, await join(client, fx.event.code), fx.questions)
    wrong = await client.post(
        f"{ADMIN}/events/{fx.event.id}/delete-data",
        headers=admin_headers,
        json={"confirm_code": "SLXXXXXXX"},
    )
    assert wrong.status_code == 422
    ok = await client.post(
        f"{ADMIN}/events/{fx.event.id}/delete-data",
        headers=admin_headers,
        json={"confirm_code": fx.event.code},
    )
    assert ok.json()["participants_deleted"] == 1
    async with get_sessionmaker()() as session:
        left = await session.scalar(
            select(func.count()).select_from(Participant).where(Participant.event_id == fx.event.id)
        )
    assert left == 0


async def test_regenerate_code_invalidates_the_old_one(client, make_event, admin_headers):
    fx = await make_event()
    new = (await client.post(f"{ADMIN}/events/{fx.event.id}/code", headers=admin_headers)).json()
    assert new["code"] != fx.event.code
    assert (await client.get(f"/api/v1/public/events/{fx.event.code}")).status_code == 404
    assert (await client.get(f"/api/v1/public/events/{new['code']}")).status_code == 200


async def test_new_live_link_replaces_the_old_one(client, make_event, admin_headers):
    fx = await make_event()
    url = (
        await client.post(f"{ADMIN}/events/{fx.event.id}/live-link", headers=admin_headers)
    ).json()["live_url"]
    token = url.split("#k=")[1]
    old = await client.get(
        f"/api/v1/live/{fx.event.id}/qr.svg", headers={"X-Live-Token": fx.live_token}
    )
    new = await client.get(f"/api/v1/live/{fx.event.id}/qr.svg", headers={"X-Live-Token": token})
    assert old.status_code == 401 and new.status_code == 200


async def test_qr_download(client, make_event, admin_headers):
    fx = await make_event()
    png = await client.get(f"{ADMIN}/events/{fx.event.id}/qr.png", headers=admin_headers)
    assert png.status_code == 200 and png.content.startswith(b"\x89PNG")
    assert "attachment" in png.headers["content-disposition"]
