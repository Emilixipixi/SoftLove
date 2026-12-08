"""Reglas del Modo Dúo: códigos, límites por dispositivo y vencimiento."""

import uuid
from datetime import timedelta
from typing import Any

from sqlalchemy import func, or_, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.errors import AppError
from app.core.security import DUO_ALPHABET, random_code
from app.models import DuoSession, Event, Participant, ParticipationAttempt
from app.models.base import utcnow
from app.models.enums import DuoStatus, EventStatus

DUO_CODE_LENGTH = 6
DUO_TTL = timedelta(minutes=10)
OPEN_STATUSES = (DuoStatus.WAITING, DuoStatus.PENDING_CONFIRMATION)
COUNTED_STATUSES = (DuoStatus.WAITING, DuoStatus.PENDING_CONFIRMATION, DuoStatus.COMPLETED)


def check_event(event: Event) -> None:
    if not event.duo_enabled or event.max_duos_per_device <= 0:
        raise AppError(409, "DUO_DISABLED", "El Modo Dúo no está activado en este evento.")
    if event.status not in (EventStatus.ACTIVE, EventStatus.PAUSED):
        raise AppError(
            409, "EVENT_NOT_ACTIVE", "El Modo Dúo está disponible mientras el evento esté abierto."
        )


async def latest_attempt(session: AsyncSession, participant: Participant) -> ParticipationAttempt:
    attempt = await session.scalar(
        select(ParticipationAttempt).where(
            ParticipationAttempt.participant_id == participant.id,
            ParticipationAttempt.is_latest_completed.is_(True),
        )
    )
    if attempt is None:
        raise AppError(409, "DUO_NEEDS_RESULT", "Primero termina tu conversación con SoftBot.")
    return attempt


def involves(participant_id: uuid.UUID) -> Any:
    return or_(
        DuoSession.host_participant_id == participant_id,
        DuoSession.guest_participant_id == participant_id,
    )


async def expire_old(session: AsyncSession, event_id: uuid.UUID) -> None:
    now = utcnow()
    rows = await session.scalars(
        select(DuoSession).where(
            DuoSession.event_id == event_id,
            DuoSession.status.in_(OPEN_STATUSES),
            DuoSession.expires_at <= now,
        )
    )
    for duo in rows:
        duo.status = DuoStatus.EXPIRED


async def cancel_open(session: AsyncSession, participant_id: uuid.UUID) -> None:
    """Un dispositivo participa en un solo dúo abierto a la vez."""
    rows = await session.scalars(
        select(DuoSession).where(involves(participant_id), DuoSession.status.in_(OPEN_STATUSES))
    )
    for duo in rows:
        duo.status = DuoStatus.CANCELLED


async def check_limit(session: AsyncSession, participant: Participant, event: Event) -> None:
    used = await session.scalar(
        select(func.count())
        .select_from(DuoSession)
        .where(involves(participant.id), DuoSession.status == DuoStatus.COMPLETED)
    )
    if int(used or 0) >= event.max_duos_per_device:
        raise AppError(
            409,
            "DUO_LIMIT",
            f"Ya hiciste {event.max_duos_per_device} comparaciones en este evento.",
            {"max_duos": event.max_duos_per_device},
        )


async def unique_code(session: AsyncSession) -> str:
    for _ in range(10):
        code = random_code(DUO_CODE_LENGTH, DUO_ALPHABET)
        taken = await session.scalar(
            select(func.count())
            .select_from(DuoSession)
            .where(DuoSession.code == code, DuoSession.status.in_(OPEN_STATUSES))
        )
        if not taken:
            return code
    raise AppError(503, "DUO_CODE_UNAVAILABLE", "No pudimos generar un código. Intenta de nuevo.")
