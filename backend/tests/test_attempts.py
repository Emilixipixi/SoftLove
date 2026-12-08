"""Intentos, respuestas y límite de intentos validado en el backend."""

from datetime import timedelta

from sqlalchemy import func, select, update

from app.core.db import get_sessionmaker
from app.core.security import hash_token
from app.models import Event, Participant, ParticipationAttempt, Response
from app.models.base import utcnow
from app.models.enums import AttemptStatus, EventStatus
from tests.conftest import join, play


async def test_full_conversation_returns_profile(client, make_event):
    fx = await make_event()
    headers = await join(client, fx.event.code)

    activity = await client.get("/api/v1/participant/activity", headers=headers)
    assert activity.status_code == 200
    questions = activity.json()["questions"]
    assert len(questions) == 10
    assert "keywords" not in questions[0]["options"][0]

    profile = await play(client, headers, fx.questions)
    assert profile["title"]
    assert len(profile["traits"]) == 3

    status = (await client.get("/api/v1/participant/status", headers=headers)).json()
    assert status["attempts_left"] == 4
    assert status["has_result"] is True

    result = await client.get("/api/v1/participant/result", headers=headers)
    assert result.json()["key"] == profile["key"]


async def test_incomplete_attempt_cannot_finish(client, make_event):
    fx = await make_event()
    headers = await join(client, fx.event.code)
    attempt_id = (await client.post("/api/v1/participant/attempts", headers=headers)).json()["id"]
    q = fx.questions[0]
    await client.put(
        f"/api/v1/participant/attempts/{attempt_id}/responses/{q.id}",
        headers=headers,
        json={"option_id": str(q.options[0].id)},
    )
    resp = await client.post(f"/api/v1/participant/attempts/{attempt_id}/complete", headers=headers)
    assert resp.status_code == 409
    assert len(resp.json()["error"]["details"]["missing_question_ids"]) == 9


async def test_option_must_belong_to_question(client, make_event):
    fx = await make_event()
    headers = await join(client, fx.event.code)
    attempt_id = (await client.post("/api/v1/participant/attempts", headers=headers)).json()["id"]
    wrong_option = fx.questions[1].options[0]
    resp = await client.put(
        f"/api/v1/participant/attempts/{attempt_id}/responses/{fx.questions[0].id}",
        headers=headers,
        json={"option_id": str(wrong_option.id)},
    )
    assert resp.status_code == 422
    assert resp.json()["error"]["code"] == "INVALID_OPTION"


async def test_changing_an_answer_keeps_one_row(client, make_event):
    fx = await make_event()
    headers = await join(client, fx.event.code)
    attempt_id = (await client.post("/api/v1/participant/attempts", headers=headers)).json()["id"]
    q = fx.questions[0]
    for option in (q.options[0], q.options[2]):
        resp = await client.put(
            f"/api/v1/participant/attempts/{attempt_id}/responses/{q.id}",
            headers=headers,
            json={"option_id": str(option.id)},
        )
        assert resp.status_code == 204
    async with get_sessionmaker()() as session:
        rows = list(await session.scalars(select(Response).where(Response.question_id == q.id)))
    assert len(rows) == 1
    assert rows[0].option_id == q.options[2].id


async def test_participant_cannot_touch_another_attempt(client, make_event):
    fx = await make_event()
    owner = await join(client, fx.event.code)
    intruder = await join(client, fx.event.code)
    attempt_id = (await client.post("/api/v1/participant/attempts", headers=owner)).json()["id"]
    q = fx.questions[0]
    resp = await client.put(
        f"/api/v1/participant/attempts/{attempt_id}/responses/{q.id}",
        headers=intruder,
        json={"option_id": str(q.options[0].id)},
    )
    assert resp.status_code == 404
    complete = await client.post(
        f"/api/v1/participant/attempts/{attempt_id}/complete", headers=intruder
    )
    assert complete.status_code == 404


async def test_cooldown_after_max_attempts_and_reset(client, make_event):
    fx = await make_event(max_attempts=5, cooldown_minutes=15)
    headers = await join(client, fx.event.code)
    for i in range(5):
        await play(client, headers, fx.questions, choice=i)

    blocked = await client.post("/api/v1/participant/attempts", headers=headers)
    assert blocked.status_code == 409
    error = blocked.json()["error"]
    assert error["code"] == "COOLDOWN_ACTIVE"
    assert 14 * 60 < error["details"]["retry_after_seconds"] <= 15 * 60

    status = (await client.get("/api/v1/participant/status", headers=headers)).json()
    assert status["attempts_left"] == 0
    assert status["retry_after_seconds"] > 0

    # Simula que pasaron los 15 minutos.
    token_hash = hash_token(headers["X-Participant-Token"])
    async with get_sessionmaker()() as session:
        await session.execute(
            update(Participant)
            .where(Participant.token_hash == token_hash)
            .values(cooldown_until=utcnow() - timedelta(seconds=1))
        )
        await session.commit()

    status = (await client.get("/api/v1/participant/status", headers=headers)).json()
    assert status["attempts_left"] == 5
    again = await client.post("/api/v1/participant/attempts", headers=headers)
    assert again.status_code == 201


async def test_abandoned_attempts_do_not_count(client, make_event):
    fx = await make_event()
    headers = await join(client, fx.event.code)
    first = (await client.post("/api/v1/participant/attempts", headers=headers)).json()["id"]
    await play(client, headers, fx.questions)  # inicia otro: el primero queda abandonado

    async with get_sessionmaker()() as session:
        abandoned = await session.get(ParticipationAttempt, first)
        assert abandoned is not None
        assert abandoned.status == AttemptStatus.ABANDONED
    status = (await client.get("/api/v1/participant/status", headers=headers)).json()
    assert status["attempts_left"] == 4


async def test_only_one_latest_completed_per_device(client, make_event):
    fx = await make_event()
    headers = await join(client, fx.event.code)
    await play(client, headers, fx.questions, choice=0)
    await play(client, headers, fx.questions, choice=1)
    async with get_sessionmaker()() as session:
        latest = await session.scalar(
            select(func.count())
            .select_from(ParticipationAttempt)
            .where(
                ParticipationAttempt.event_id == fx.event.id,
                ParticipationAttempt.is_latest_completed.is_(True),
            )
        )
    assert latest == 1


async def test_paused_event_blocks_new_attempts_but_lets_finish(client, make_event):
    fx = await make_event()
    headers = await join(client, fx.event.code)
    attempt_id = (await client.post("/api/v1/participant/attempts", headers=headers)).json()["id"]

    async with get_sessionmaker()() as session:
        await session.execute(
            update(Event).where(Event.id == fx.event.id).values(status=EventStatus.PAUSED)
        )
        await session.commit()

    blocked = await client.post("/api/v1/participant/attempts", headers=headers)
    assert blocked.json()["error"]["code"] == "EVENT_PAUSED"

    for q in fx.questions:
        await client.put(
            f"/api/v1/participant/attempts/{attempt_id}/responses/{q.id}",
            headers=headers,
            json={"option_id": str(q.options[0].id)},
        )
    done = await client.post(f"/api/v1/participant/attempts/{attempt_id}/complete", headers=headers)
    assert done.status_code == 200


async def test_finished_event_rejects_participant(client, make_event):
    fx = await make_event()
    headers = await join(client, fx.event.code)
    async with get_sessionmaker()() as session:
        await session.execute(
            update(Event).where(Event.id == fx.event.id).values(status=EventStatus.FINISHED)
        )
        await session.commit()
    resp = await client.get("/api/v1/participant/status", headers=headers)
    assert resp.status_code == 410
