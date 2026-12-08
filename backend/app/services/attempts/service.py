"""Participantes anónimos, intentos y respuestas.

Reglas (documento de arquitectura, sección 4.1):
- Cada dispositivo completa hasta `max_attempts` conversaciones; al llegar al límite
  espera `cooldown_minutes`. Solo cuentan las completadas.
- Un solo intento en curso por dispositivo; los viejos o reemplazados quedan abandonados.
- Para las estadísticas solo cuenta la última conversación completada de cada dispositivo.
Toda la validación ocurre aquí, en el backend.
"""

import math
import uuid
from datetime import datetime, timedelta

from sqlalchemy import select, update
from sqlalchemy.dialects.postgresql import insert
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import get_settings
from app.core.errors import AppError
from app.models import Event, Option, Participant, ParticipationAttempt, Question, Response
from app.models.base import utcnow
from app.models.enums import AttemptStatus, EventStatus
from app.services.attempts.participants import (
    get_participant,
    lock_participant,
    refresh_cycle,
    register_participant,
)
from app.services.attempts.status import ParticipantStatus, participant_status
from app.services.profile.catalog import Profile, compute_profile

__all__ = [
    "ParticipantStatus",
    "get_participant",
    "participant_status",
    "register_participant",
]


async def start_attempt(
    session: AsyncSession, participant: Participant, event: Event
) -> ParticipationAttempt:
    if event.status == EventStatus.PAUSED:
        raise AppError(409, "EVENT_PAUSED", "El evento está en pausa. Vuelve en un momento.")
    if event.status != EventStatus.ACTIVE:
        raise AppError(409, "EVENT_NOT_OPEN", "Este evento no está abierto.")

    now = utcnow()
    locked = await lock_participant(session, participant.id)
    refresh_cycle(locked, now)
    if locked.cooldown_until is not None and locked.cooldown_until > now:
        retry = math.ceil((locked.cooldown_until - now).total_seconds())
        await session.rollback()
        raise AppError(
            409,
            "COOLDOWN_ACTIVE",
            "Llegaste al límite de conversaciones. Tómate un respiro.",
            {"retry_after_seconds": retry},
        )

    # Cualquier intento en curso anterior queda abandonado (no cuenta).
    await session.execute(
        update(ParticipationAttempt)
        .where(
            ParticipationAttempt.participant_id == locked.id,
            ParticipationAttempt.status == AttemptStatus.IN_PROGRESS,
        )
        .values(status=AttemptStatus.ABANDONED)
    )
    attempt = ParticipationAttempt(
        participant_id=locked.id, event_id=event.id, started_at=now, is_demo=False
    )
    session.add(attempt)
    await session.commit()
    return attempt


async def get_open_attempt(
    session: AsyncSession, participant: Participant, attempt_id: uuid.UUID
) -> ParticipationAttempt:
    attempt = await session.get(ParticipationAttempt, attempt_id)
    # Un participante nunca puede ver ni tocar intentos de otro: se responde 404 igual.
    if attempt is None or attempt.participant_id != participant.id:
        raise AppError(404, "ATTEMPT_NOT_FOUND", "No encontramos esa conversación.")
    if attempt.status != AttemptStatus.IN_PROGRESS:
        raise AppError(409, "ATTEMPT_CLOSED", "Esa conversación ya terminó.")
    limit = utcnow() - timedelta(minutes=get_settings().attempt_abandon_minutes)
    if attempt.started_at <= limit:
        attempt.status = AttemptStatus.ABANDONED
        await session.commit()
        raise AppError(409, "ATTEMPT_EXPIRED", "La conversación expiró. Empieza otra.")
    return attempt


async def save_response(
    session: AsyncSession,
    participant: Participant,
    event: Event,
    attempt_id: uuid.UUID,
    question_id: uuid.UUID,
    option_id: uuid.UUID,
) -> None:
    attempt = await get_open_attempt(session, participant, attempt_id)
    option = await session.scalar(
        select(Option)
        .join(Question, Question.id == Option.question_id)
        .where(
            Option.id == option_id,
            Option.question_id == question_id,
            Question.activity_id == event.activity_id,
        )
    )
    if option is None:
        raise AppError(422, "INVALID_OPTION", "Esa opción no corresponde a la pregunta.")

    stmt = insert(Response).values(
        id=uuid.uuid4(),
        attempt_id=attempt.id,
        question_id=question_id,
        option_id=option_id,
        is_demo=False,
    )
    await session.execute(
        stmt.on_conflict_do_update(
            constraint="uq_responses_attempt_question", set_={"option_id": option_id}
        )
    )
    await session.commit()


async def _trait_tags_for_attempt(session: AsyncSession, attempt_id: uuid.UUID) -> list[list[str]]:
    rows = await session.scalars(
        select(Option.trait_tags)
        .join(Response, Response.option_id == Option.id)
        .where(Response.attempt_id == attempt_id)
    )
    return [list(tags) for tags in rows]


async def _check_all_answered(session: AsyncSession, event: Event, attempt_id: uuid.UUID) -> None:
    question_ids = set(
        await session.scalars(select(Question.id).where(Question.activity_id == event.activity_id))
    )
    answered = set(
        await session.scalars(select(Response.question_id).where(Response.attempt_id == attempt_id))
    )
    missing = question_ids - answered
    if missing:
        raise AppError(
            409,
            "ATTEMPT_INCOMPLETE",
            "Faltan preguntas por responder.",
            {"missing_question_ids": sorted(str(q) for q in missing)},
        )


async def _mark_latest_completed(
    session: AsyncSession, attempt: ParticipationAttempt, participant: Participant, now: datetime
) -> None:
    # La conversación anterior deja de contar para Live; la nueva pasa a ser la última.
    await session.execute(
        update(ParticipationAttempt)
        .where(
            ParticipationAttempt.participant_id == participant.id,
            ParticipationAttempt.is_latest_completed.is_(True),
        )
        .values(is_latest_completed=False)
    )
    attempt.status = AttemptStatus.COMPLETED
    attempt.completed_at = now
    attempt.is_latest_completed = True


async def complete_attempt(
    session: AsyncSession, participant: Participant, event: Event, attempt_id: uuid.UUID
) -> Profile:
    attempt = await get_open_attempt(session, participant, attempt_id)
    await _check_all_answered(session, event, attempt.id)

    profile = compute_profile(await _trait_tags_for_attempt(session, attempt.id))
    now = utcnow()
    locked = await lock_participant(session, participant.id)
    refresh_cycle(locked, now)
    await _mark_latest_completed(session, attempt, locked, now)
    attempt.profile_key = profile.key

    locked.attempts_in_cycle += 1
    if locked.attempts_in_cycle >= event.max_attempts:
        locked.cooldown_until = now + timedelta(minutes=event.cooldown_minutes)

    await session.commit()
    return profile


async def latest_profile(session: AsyncSession, participant: Participant) -> Profile:
    attempt = await session.scalar(
        select(ParticipationAttempt).where(
            ParticipationAttempt.participant_id == participant.id,
            ParticipationAttempt.is_latest_completed.is_(True),
        )
    )
    if attempt is None:
        raise AppError(404, "RESULT_NOT_FOUND", "Todavía no terminas una conversación.")
    return compute_profile(await _trait_tags_for_attempt(session, attempt.id))
