"""Estado del dispositivo: intentos que le quedan, espera y conversación en curso."""

import math
import uuid
from dataclasses import dataclass
from datetime import datetime, timedelta

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import get_settings
from app.models import Event, Participant, ParticipationAttempt
from app.models.base import utcnow
from app.models.enums import AttemptStatus, EventStatus


@dataclass(frozen=True)
class ParticipantStatus:
    event_status: EventStatus
    max_attempts: int
    attempts_left: int
    cooldown_until: datetime | None
    retry_after_seconds: int
    has_result: bool
    in_progress_attempt_id: uuid.UUID | None


async def participant_status(
    session: AsyncSession, participant: Participant, event: Event
) -> ParticipantStatus:
    now = utcnow()
    in_cooldown = participant.cooldown_until is not None and participant.cooldown_until > now
    used = participant.attempts_in_cycle if in_cooldown or participant.cooldown_until is None else 0
    retry = (
        math.ceil((participant.cooldown_until - now).total_seconds())
        if in_cooldown and participant.cooldown_until is not None
        else 0
    )
    has_result = bool(
        await session.scalar(
            select(func.count())
            .select_from(ParticipationAttempt)
            .where(
                ParticipationAttempt.participant_id == participant.id,
                ParticipationAttempt.is_latest_completed.is_(True),
            )
        )
    )
    in_progress = await current_in_progress(session, participant.id, now)
    return ParticipantStatus(
        event_status=event.status,
        max_attempts=event.max_attempts,
        attempts_left=0 if in_cooldown else max(event.max_attempts - used, 0),
        cooldown_until=participant.cooldown_until if in_cooldown else None,
        retry_after_seconds=retry,
        has_result=has_result,
        in_progress_attempt_id=in_progress.id if in_progress else None,
    )


async def current_in_progress(
    session: AsyncSession, participant_id: uuid.UUID, now: datetime
) -> ParticipationAttempt | None:
    limit = now - timedelta(minutes=get_settings().attempt_abandon_minutes)
    return await session.scalar(
        select(ParticipationAttempt).where(
            ParticipationAttempt.participant_id == participant_id,
            ParticipationAttempt.status == AttemptStatus.IN_PROGRESS,
            ParticipationAttempt.started_at > limit,
        )
    )
