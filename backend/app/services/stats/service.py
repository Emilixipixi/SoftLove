"""Estadísticas agregadas con umbral mínimo.

- Solo cuenta la última conversación completada de cada dispositivo.
- Datos demo y reales nunca se mezclan: se elige según `event.demo_mode`.
- Si una pregunta tiene menos respuestas que el umbral, no se devuelve ningún
  conteo ni porcentaje, solo cuántas faltan.
"""

import uuid
from dataclasses import dataclass, field

from sqlalchemy import delete, func, select
from sqlalchemy.dialects.postgresql import insert
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.models import Event, EventResult, Participant, ParticipationAttempt, Question, Response
from app.models.base import utcnow

MIN_THRESHOLD = 5


@dataclass(frozen=True)
class OptionShare:
    option_id: uuid.UUID
    label: str
    icon: str
    percent: int


@dataclass(frozen=True)
class QuestionStats:
    question_id: uuid.UUID
    position: int
    label: str
    ready: bool
    needed: int
    total: int | None
    options: list[OptionShare] = field(default_factory=list)


def effective_threshold(event: Event) -> int:
    return max(event.stats_threshold, MIN_THRESHOLD)


def _percentages(counts: list[int]) -> list[int]:
    """Porcentajes enteros que suman 100 (método del resto mayor)."""
    total = sum(counts)
    if total == 0:
        return [0 for _ in counts]
    raw = [c * 100 / total for c in counts]
    floors = [int(r) for r in raw]
    remaining = 100 - sum(floors)
    order = sorted(range(len(raw)), key=lambda i: (raw[i] - floors[i], counts[i]), reverse=True)
    for i in order[:remaining]:
        floors[i] += 1
    return floors


async def _raw_counts(
    session: AsyncSession, event_id: uuid.UUID, demo: bool
) -> dict[tuple[uuid.UUID, uuid.UUID], int]:
    rows = await session.execute(
        select(Response.question_id, Response.option_id, func.count())
        .join(ParticipationAttempt, ParticipationAttempt.id == Response.attempt_id)
        .where(
            ParticipationAttempt.event_id == event_id,
            ParticipationAttempt.is_latest_completed.is_(True),
            ParticipationAttempt.is_demo.is_(demo),
        )
        .group_by(Response.question_id, Response.option_id)
    )
    return {(row[0], row[1]): int(row[2]) for row in rows}


def _stats_for(
    q: Question, counts: dict[tuple[uuid.UUID, uuid.UUID], int], threshold: int
) -> QuestionStats:
    per_option = [counts.get((q.id, o.id), 0) for o in q.options]
    total = sum(per_option)
    if total < threshold:
        return QuestionStats(
            question_id=q.id,
            position=q.position,
            label=q.live_label,
            ready=False,
            needed=threshold - total,
            total=None,
        )
    return QuestionStats(
        question_id=q.id,
        position=q.position,
        label=q.live_label,
        ready=True,
        needed=0,
        total=total,
        options=[
            OptionShare(option_id=o.id, label=o.label, icon=o.icon, percent=p)
            for o, p in zip(q.options, _percentages(per_option), strict=True)
        ],
    )


async def question_stats(session: AsyncSession, event: Event) -> list[QuestionStats]:
    counts = await _raw_counts(session, event.id, event.demo_mode)
    questions = await session.scalars(
        select(Question)
        .options(selectinload(Question.options))
        .where(Question.activity_id == event.activity_id)
        .order_by(Question.position)
    )
    threshold = effective_threshold(event)
    return [_stats_for(q, counts, threshold) for q in questions]


async def participant_count(session: AsyncSession, event: Event) -> int:
    """Dispositivos únicos (no intentos) del modo actual del evento."""
    value = await session.scalar(
        select(func.count())
        .select_from(Participant)
        .where(Participant.event_id == event.id, Participant.is_demo.is_(event.demo_mode))
    )
    return int(value or 0)


async def refresh_event_results(session: AsyncSession, event: Event) -> None:
    """Guarda una foto de los agregados (reales y demo) en event_results."""
    now = utcnow()
    await session.execute(delete(EventResult).where(EventResult.event_id == event.id))
    rows = []
    for demo in (False, True):
        for (question_id, option_id), count in (await _raw_counts(session, event.id, demo)).items():
            rows.append(
                {
                    "event_id": event.id,
                    "question_id": question_id,
                    "option_id": option_id,
                    "is_demo": demo,
                    "count": count,
                    "updated_at": now,
                }
            )
    if rows:
        await session.execute(insert(EventResult), rows)
    await session.commit()
