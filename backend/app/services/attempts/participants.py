"""Participantes anónimos: un token por dispositivo, sin datos personales."""

import uuid
from datetime import datetime, timedelta

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import get_settings
from app.core.errors import AppError
from app.core.security import hash_token, new_token
from app.models import Event, Participant
from app.models.base import utcnow
from app.models.enums import EventStatus


async def register_participant(session: AsyncSession, event: Event) -> tuple[Participant, str]:
    if event.status not in (EventStatus.ACTIVE, EventStatus.PAUSED):
        raise AppError(409, "EVENT_NOT_OPEN", "Este evento no está abierto.")
    token = new_token()
    participant = Participant(
        event_id=event.id,
        token_hash=hash_token(token),
        expires_at=utcnow() + timedelta(hours=get_settings().participant_session_hours),
        is_demo=False,
    )
    session.add(participant)
    await session.commit()
    return participant, token


async def get_participant(session: AsyncSession, token: str) -> tuple[Participant, Event]:
    if not token:
        raise AppError(401, "PARTICIPANT_TOKEN_INVALID", "Tu sesión no es válida.")
    participant = await session.scalar(
        select(Participant).where(Participant.token_hash == hash_token(token))
    )
    if participant is None or participant.expires_at <= utcnow():
        raise AppError(401, "PARTICIPANT_TOKEN_INVALID", "Tu sesión no es válida o expiró.")
    event = await session.get(Event, participant.event_id)
    if event is None:
        raise AppError(401, "PARTICIPANT_TOKEN_INVALID", "Tu sesión no es válida.")
    if event.status == EventStatus.FINISHED:
        raise AppError(410, "EVENT_FINISHED", "Este evento ya terminó.")
    return participant, event


async def lock_participant(session: AsyncSession, participant_id: uuid.UUID) -> Participant:
    locked = await session.scalar(
        select(Participant).where(Participant.id == participant_id).with_for_update()
    )
    assert locked is not None
    return locked


def refresh_cycle(participant: Participant, now: datetime) -> None:
    """Si la espera ya pasó, el dispositivo empieza un ciclo nuevo de intentos."""
    if participant.cooldown_until is not None and participant.cooldown_until <= now:
        participant.cooldown_until = None
        participant.attempts_in_cycle = 0
