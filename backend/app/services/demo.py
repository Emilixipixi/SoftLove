"""Datos de demostración: participantes simulados, siempre marcados con is_demo=True.

Nunca se mezclan con respuestas reales: Live muestra unos u otros según el modo demo del evento,
y la pantalla lleva la insignia "DATOS DE DEMOSTRACIÓN".
"""

import random
from datetime import timedelta

from sqlalchemy import delete, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.core.security import hash_token, new_token
from app.models import Event, Option, Participant, ParticipationAttempt, Question, Response
from app.models.base import utcnow
from app.models.enums import AttemptStatus
from app.services.profile.catalog import compute_profile

DEMO_PARTICIPANTS = 40


def _demo_picks(questions: list[Question], rng: random.Random) -> list[Option]:
    picks: list[Option] = []
    for q in questions:
        # Pesos sesgados para que los gráficos demo no sean uniformes.
        weights = [len(q.options) - i + rng.random() * 2 for i in range(len(q.options))]
        picks.append(rng.choices(q.options, weights=weights, k=1)[0])
    return picks


async def _add_demo_participant(
    session: AsyncSession, event: Event, questions: list[Question], picks: list[Option]
) -> None:
    now = utcnow()
    participant = Participant(
        event_id=event.id,
        token_hash=hash_token(new_token()),
        expires_at=now + timedelta(days=1),
        attempts_in_cycle=1,
        is_demo=True,
    )
    session.add(participant)
    await session.flush()
    attempt = ParticipationAttempt(
        participant_id=participant.id,
        event_id=event.id,
        status=AttemptStatus.COMPLETED,
        is_latest_completed=True,
        profile_key=compute_profile([o.trait_tags for o in picks]).key,
        started_at=now,
        completed_at=now,
        is_demo=True,
    )
    session.add(attempt)
    await session.flush()
    for q, o in zip(questions, picks, strict=True):
        session.add(Response(attempt_id=attempt.id, question_id=q.id, option_id=o.id, is_demo=True))


async def simulate_participants(
    session: AsyncSession, event: Event, count: int = DEMO_PARTICIPANTS
) -> None:
    rng = random.Random(2026)  # noqa: S311 (datos demo reproducibles, no criptográfico)
    questions = list(
        await session.scalars(
            select(Question)
            .options(selectinload(Question.options))
            .where(Question.activity_id == event.activity_id)
            .order_by(Question.position)
        )
    )
    for _ in range(count):
        await _add_demo_participant(session, event, questions, _demo_picks(questions, rng))
    await session.flush()


async def has_demo_data(session: AsyncSession, event: Event) -> bool:
    found = await session.scalar(
        select(Participant.id)
        .where(Participant.event_id == event.id, Participant.is_demo.is_(True))
        .limit(1)
    )
    return found is not None


async def clear_demo_data(session: AsyncSession, event: Event) -> None:
    """Borra solo lo simulado (respuestas, intentos y dúos caen en cascada)."""
    await session.execute(
        delete(Participant).where(Participant.event_id == event.id, Participant.is_demo.is_(True))
    )
