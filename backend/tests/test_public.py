"""Consulta de evento e ingreso anónimo con consentimiento."""

from sqlalchemy import func, select

from app.core.db import get_sessionmaker
from app.models import Participant
from app.models.enums import EventStatus


async def test_read_event_normalizes_code(client, make_event):
    fx = await make_event()
    code = fx.event.code
    messy = f" {code[:4].lower()}-{code[4:]} "
    resp = await client.get(f"/api/v1/public/events/{messy}")
    assert resp.status_code == 200
    body = resp.json()
    assert body["name"] == "Evento de prueba"
    assert body["status"] == "active"
    assert "code" not in body and "live_token_hash" not in body


async def test_unknown_event_uses_error_format(client):
    resp = await client.get("/api/v1/public/events/SLNOEXISTE")
    assert resp.status_code == 404
    assert resp.json()["error"]["code"] == "EVENT_NOT_FOUND"


async def test_join_requires_consent_and_saves_nothing_without_it(client, make_event):
    fx = await make_event()
    resp = await client.post(
        f"/api/v1/public/events/{fx.event.code}/participants", json={"consent": False}
    )
    assert resp.status_code == 422
    assert resp.json()["error"]["code"] == "VALIDATION_ERROR"
    async with get_sessionmaker()() as session:
        count = await session.scalar(
            select(func.count()).select_from(Participant).where(Participant.event_id == fx.event.id)
        )
    assert count == 0


async def test_join_returns_token_and_stores_only_hash(client, make_event):
    fx = await make_event()
    resp = await client.post(
        f"/api/v1/public/events/{fx.event.code}/participants", json={"consent": True}
    )
    assert resp.status_code == 201
    token = resp.json()["token"]
    assert len(token) >= 40
    async with get_sessionmaker()() as session:
        participant = await session.scalar(
            select(Participant).where(Participant.event_id == fx.event.id)
        )
    assert participant is not None
    assert participant.token_hash != token
    assert not participant.is_demo


async def test_cannot_join_draft_event(client, make_event):
    fx = await make_event(status=EventStatus.DRAFT)
    resp = await client.post(
        f"/api/v1/public/events/{fx.event.code}/participants", json={"consent": True}
    )
    assert resp.status_code == 409
    assert resp.json()["error"]["code"] == "EVENT_NOT_OPEN"


async def test_invalid_participant_token(client):
    resp = await client.get(
        "/api/v1/participant/status", headers={"X-Participant-Token": "inventado"}
    )
    assert resp.status_code == 401
    assert resp.json()["error"]["code"] == "PARTICIPANT_TOKEN_INVALID"
