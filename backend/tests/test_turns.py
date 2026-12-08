"""Turnos de voz: confirmar, repreguntar, tarjetas, guardarraíles, privacidad y límites."""

import logging

from sqlalchemy import func, select, update

from app.core.db import get_sessionmaker
from app.main import app
from app.models import Event, Response
from app.services.ai.provider import get_ai_provider
from app.services.ai.types import AIProviderError
from app.services.stt.provider import get_stt_provider
from tests.conftest import join

SECRET = "frase-secreta-del-estudiante"


async def _start(client, fx):
    headers = await join(client, fx.event.code)
    attempt_id = (await client.post("/api/v1/participant/attempts", headers=headers)).json()["id"]
    return headers, attempt_id


async def _turn(client, headers, attempt_id, question, transcript, retry=False):
    return await client.post(
        f"/api/v1/participant/attempts/{attempt_id}/turns",
        headers=headers,
        json={"question_id": str(question.id), "transcript": transcript, "retry": retry},
    )


async def test_activity_reports_voice_flag(client, make_event):
    fx = await make_event()
    headers, _ = await _start(client, fx)
    body = (await client.get("/api/v1/participant/activity", headers=headers)).json()
    assert body["voice_ai_enabled"] is True


async def test_clear_answer_is_confirmed_but_not_saved(client, make_event):
    fx = await make_event()
    headers, attempt_id = await _start(client, fx)
    music = fx.questions[0]
    resp = await _turn(client, headers, attempt_id, music, "a mí me encanta el rock")
    assert resp.status_code == 200
    body = resp.json()
    assert body["action"] == "confirm"
    assert body["option_label"] == "Rock"
    assert body["softbot_reply"]
    # El turno no guarda nada: la respuesta se guarda con el endpoint normal (solo option_id).
    async with get_sessionmaker()() as session:
        count = await session.scalar(
            select(func.count()).select_from(Response).where(Response.attempt_id == attempt_id)
        )
    assert count == 0


async def test_unclear_answer_reprompts_once_then_shows_cards(client, make_event):
    fx = await make_event()
    headers, attempt_id = await _start(client, fx)
    music = fx.questions[0]
    first = (await _turn(client, headers, attempt_id, music, "no sé, el fútbol")).json()
    assert first["action"] == "reprompt"
    second = (await _turn(client, headers, attempt_id, music, "eh", retry=True)).json()
    assert second["action"] == "fallback"
    assert second["option_id"] is None


async def test_risk_signal_gets_fixed_safe_reply(client, make_event):
    fx = await make_event()
    headers, attempt_id = await _start(client, fx)
    body = (await _turn(client, headers, attempt_id, fx.questions[0], "me quiero morir")).json()
    assert body["action"] == "fallback"
    assert body["safety_flag"] == "risk"
    assert "alguien de confianza" in body["softbot_reply"]
    assert body["option_id"] is None


async def test_personal_data_is_not_echoed(client, make_event):
    fx = await make_event()
    headers, attempt_id = await _start(client, fx)
    body = (
        await _turn(
            client, headers, attempt_id, fx.questions[0], "me llamo Valentina y me gusta el pop"
        )
    ).json()
    assert body["safety_flag"] == "personal_data"
    assert body["action"] == "reprompt"
    assert "Valentina" not in body["softbot_reply"]


async def test_question_must_belong_to_the_event(client, make_event):
    fx = await make_event()
    other = await make_event()
    headers, attempt_id = await _start(client, fx)
    resp = await _turn(client, headers, attempt_id, other.questions[0], "rock")
    assert resp.status_code == 404


async def test_cannot_use_another_participants_attempt(client, make_event):
    fx = await make_event()
    _, attempt_id = await _start(client, fx)
    intruder = await join(client, fx.event.code)
    resp = await _turn(client, intruder, attempt_id, fx.questions[0], "rock")
    assert resp.status_code == 404


async def test_voice_disabled_by_school(client, make_event):
    fx = await make_event()
    async with get_sessionmaker()() as session:
        await session.execute(
            update(Event).where(Event.id == fx.event.id).values(voice_ai_enabled=False)
        )
        await session.commit()
    headers, attempt_id = await _start(client, fx)
    resp = await _turn(client, headers, attempt_id, fx.questions[0], "rock")
    assert resp.status_code == 409
    assert resp.json()["error"]["code"] == "VOICE_AI_DISABLED"


async def test_transcript_never_reaches_the_logs(client, make_event, caplog):
    class FailingProvider:
        name = "falla"

        async def interpret(self, question, transcript):
            raise AIProviderError("caída")

    app.dependency_overrides[get_ai_provider] = lambda: FailingProvider()
    try:
        fx = await make_event()
        headers, attempt_id = await _start(client, fx)
        with caplog.at_level(logging.DEBUG):
            resp = await _turn(client, headers, attempt_id, fx.questions[0], f"rock {SECRET}")
    finally:
        app.dependency_overrides.clear()
    # Con la IA real caída, el backend usa el modo mock y entiende igual.
    assert resp.json()["action"] == "confirm"
    assert any("modo mock" in r.getMessage() for r in caplog.records)
    assert all(SECRET not in r.getMessage() for r in caplog.records)


async def test_too_many_turns_falls_back_to_cards(client, make_event, monkeypatch):
    from app.core import config

    monkeypatch.setattr(config.get_settings(), "ai_max_turns_per_attempt", 5)
    fx = await make_event()
    headers, attempt_id = await _start(client, fx)
    for _ in range(5):
        await _turn(client, headers, attempt_id, fx.questions[0], "rock")
    body = (await _turn(client, headers, attempt_id, fx.questions[0], "rock")).json()
    assert body["action"] == "fallback"


async def test_audio_turn_uses_server_stt_and_discards_audio(client, make_event):
    class FakeSTT:
        name = "fake"

        async def transcribe(self, audio, mime_type):
            assert audio == b"audio-falso"
            return "prefiero el pop"

    app.dependency_overrides[get_stt_provider] = lambda: FakeSTT()
    try:
        fx = await make_event()
        headers, attempt_id = await _start(client, fx)
        resp = await client.post(
            f"/api/v1/participant/attempts/{attempt_id}/turns/audio",
            headers=headers,
            data={"question_id": str(fx.questions[0].id)},
            files={"audio": ("turno.webm", b"audio-falso", "audio/webm")},
        )
    finally:
        app.dependency_overrides.clear()
    assert resp.status_code == 200
    assert resp.json()["option_label"] == "Pop"


async def test_audio_too_large_is_rejected(client, make_event, monkeypatch):
    from app.core import config

    monkeypatch.setattr(config.get_settings(), "stt_max_bytes", 10_000)
    fx = await make_event()
    headers, attempt_id = await _start(client, fx)
    resp = await client.post(
        f"/api/v1/participant/attempts/{attempt_id}/turns/audio",
        headers=headers,
        data={"question_id": str(fx.questions[0].id)},
        files={"audio": ("turno.webm", b"0" * 10_001, "audio/webm")},
    )
    assert resp.status_code == 413
