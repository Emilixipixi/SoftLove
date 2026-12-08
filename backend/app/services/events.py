"""Consulta de eventos, códigos y enlaces públicos."""

import hmac
import re
import uuid

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.core.errors import AppError
from app.core.security import hash_token
from app.models import Event
from app.services.public_url import public_base_url

_CODE_CLEAN = re.compile(r"[\s\-]")


def normalize_code(raw: str) -> str:
    return _CODE_CLEAN.sub("", raw).upper()


def join_url(event: Event) -> str:
    return f"{public_base_url()}/e/{event.code}"


async def get_event_by_code(session: AsyncSession, raw_code: str) -> Event:
    code = normalize_code(raw_code)
    if not code or len(code) > 12:
        raise AppError(404, "EVENT_NOT_FOUND", "No encontramos ese evento.")
    event = await session.scalar(
        select(Event).options(selectinload(Event.school)).where(Event.code == code)
    )
    if event is None:
        raise AppError(404, "EVENT_NOT_FOUND", "No encontramos ese evento.")
    return event


async def get_event_for_live(session: AsyncSession, event_id: uuid.UUID, token: str) -> Event:
    """Valida el token de la pantalla Live. Responde igual si el evento no existe."""
    event = await session.scalar(
        select(Event).options(selectinload(Event.school)).where(Event.id == event_id)
    )
    if (
        event is None
        or not token
        or not hmac.compare_digest(event.live_token_hash, hash_token(token))
    ):
        raise AppError(401, "LIVE_TOKEN_INVALID", "Enlace de pantalla no válido.")
    return event
