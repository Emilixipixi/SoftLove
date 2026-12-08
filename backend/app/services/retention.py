"""Purga automática: borra eventos terminados hace más de `retention_days` días.

El borrado en cascada elimina participantes, intentos, respuestas, dúos y agregados.
"""

import asyncio
import logging
from datetime import timedelta

from sqlalchemy import delete, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.db import get_sessionmaker
from app.models import Event
from app.models.base import utcnow
from app.models.enums import EventStatus

log = logging.getLogger(__name__)


async def purge_expired_events(session: AsyncSession) -> int:
    now = utcnow()
    finished = await session.scalars(
        select(Event).where(Event.status == EventStatus.FINISHED, Event.finished_at.is_not(None))
    )
    expired_ids = [
        e.id
        for e in finished
        if e.finished_at is not None and e.finished_at + timedelta(days=e.retention_days) < now
    ]
    if expired_ids:
        await session.execute(delete(Event).where(Event.id.in_(expired_ids)))
        await session.commit()
    return len(expired_ids)


async def retention_loop(interval_seconds: float = 3600) -> None:
    while True:
        try:
            async with get_sessionmaker()() as session:
                purged = await purge_expired_events(session)
            if purged:
                log.info("Purga automática: %s evento(s) eliminados", purged)
        except Exception:
            log.exception("Fallo en la purga automática")
        await asyncio.sleep(interval_seconds)
