"""Estadísticas agregadas: umbral, última conversación por dispositivo y modo demo."""

from datetime import timedelta

from sqlalchemy import update

from app.core.db import get_sessionmaker
from app.core.security import hash_token, new_token
from app.models import Event, Participant, ParticipationAttempt, Response
from app.models.base import utcnow
from app.models.enums import AttemptStatus
from app.services.stats.service import _percentages
from tests.conftest import join, play


async def _group(client, headers):
    resp = await client.get("/api/v1/participant/group-stats", headers=headers)
    assert resp.status_code == 200
    return resp.json()


async def test_below_threshold_reveals_no_counts(client, make_event):
    fx = await make_event(stats_threshold=5)
    headers = await join(client, fx.event.code)
    await play(client, headers, fx.questions)
    body = await _group(client, headers)
    first = body["questions"][0]
    assert first["ready"] is False
    assert first["needed"] == 4
    assert first["total"] is None
    assert first["options"] == []


async def test_threshold_reached_shows_percentages(client, make_event):
    fx = await make_event(stats_threshold=5)
    first_headers = None
    for i in range(5):
        headers = await join(client, fx.event.code)
        first_headers = first_headers or headers
        await play(client, headers, fx.questions, choice=i % 2)
    body = await _group(client, first_headers)
    q = body["questions"][0]
    assert q["ready"] is True
    assert q["total"] == 5
    assert sum(o["percent"] for o in q["options"]) == 100
    assert body["participants"] == 5


async def test_only_last_conversation_counts(client, make_event):
    fx = await make_event(stats_threshold=5)
    devices = [await join(client, fx.event.code) for _ in range(5)]
    for headers in devices:
        await play(client, headers, fx.questions, choice=0)
    # Un dispositivo repite y cambia todas sus respuestas.
    await play(client, devices[0], fx.questions, choice=1)

    body = await _group(client, devices[0])
    q = body["questions"][0]
    assert q["total"] == 5
    by_label = {o["label"]: o["percent"] for o in q["options"]}
    assert by_label[fx.questions[0].options[0].label] == 80
    assert by_label[fx.questions[0].options[1].label] == 20


async def _add_demo_participants(fx, n: int) -> None:
    async with get_sessionmaker()() as session:
        for _ in range(n):
            p = Participant(
                event_id=fx.event.id,
                token_hash=hash_token(new_token()),
                expires_at=utcnow() + timedelta(hours=1),
                is_demo=True,
            )
            session.add(p)
            await session.flush()
            a = ParticipationAttempt(
                participant_id=p.id,
                event_id=fx.event.id,
                status=AttemptStatus.COMPLETED,
                is_latest_completed=True,
                is_demo=True,
            )
            session.add(a)
            await session.flush()
            for q in fx.questions:
                session.add(
                    Response(
                        attempt_id=a.id, question_id=q.id, option_id=q.options[-1].id, is_demo=True
                    )
                )
        await session.commit()


async def test_demo_and_real_data_never_mix(client, make_event):
    fx = await make_event(stats_threshold=5)
    await _add_demo_participants(fx, 6)
    headers = await join(client, fx.event.code)
    await play(client, headers, fx.questions, choice=0)

    real = await _group(client, headers)
    assert real["demo_mode"] is False
    assert real["participants"] == 1
    assert real["questions"][0]["ready"] is False

    async with get_sessionmaker()() as session:
        await session.execute(update(Event).where(Event.id == fx.event.id).values(demo_mode=True))
        await session.commit()

    demo = await _group(client, headers)
    assert demo["demo_mode"] is True
    assert demo["participants"] == 6
    q = demo["questions"][0]
    assert q["total"] == 6
    assert {o["label"]: o["percent"] for o in q["options"]}[
        fx.questions[0].options[-1].label
    ] == 100


def test_percentages_always_sum_100():
    for counts in ([1, 1, 1], [2, 1, 0, 0], [7, 3, 3, 1, 1], [0, 0, 0]):
        result = _percentages(counts)
        assert len(result) == len(counts)
        assert sum(result) == (100 if sum(counts) else 0)
