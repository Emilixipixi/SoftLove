"""Construcción del estado de Live y avisos tras cada conversación completada."""

import uuid
from typing import Any

from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.core.config import get_settings
from app.core.db import get_sessionmaker
from app.models import Event
from app.services.events import join_url
from app.services.live.hub import hub
from app.services.stats.service import (
    QuestionStats,
    effective_threshold,
    participant_count,
    question_stats,
    refresh_event_results,
)


def stats_payload(stats: list[QuestionStats]) -> list[dict[str, Any]]:
    return [
        {
            "question_id": str(s.question_id),
            "position": s.position,
            "label": s.label,
            "ready": s.ready,
            "needed": s.needed,
            "total": s.total,
            "options": [
                {
                    "option_id": str(o.option_id),
                    "label": o.label,
                    "icon": o.icon,
                    "percent": o.percent,
                }
                for o in s.options
            ],
        }
        for s in stats
    ]


async def build_snapshot(session: AsyncSession, event: Event) -> dict[str, Any]:
    return {
        "event": {
            "id": str(event.id),
            "name": event.name,
            "school": event.school.name,
            "status": event.status.value,
            "code": event.code,
            "demo_mode": event.demo_mode,
            "stats_threshold": effective_threshold(event),
            "live_screen": event.live_screen.value,
            "active_question_id": str(event.active_question_id)
            if event.active_question_id
            else None,
        },
        "join_url": join_url(event),
        "participants": await participant_count(session, event),
        "stats": stats_payload(await question_stats(session, event)),
    }


async def _push_stats(event_id: uuid.UUID) -> None:
    async with get_sessionmaker()() as session:
        event = await session.get(Event, event_id, options=[selectinload(Event.school)])
        if event is None:
            return
        await refresh_event_results(session, event)
        await hub.broadcast(
            event_id, "stats.update", {"stats": stats_payload(await question_stats(session, event))}
        )


async def notify_participant_joined(session: AsyncSession, event: Event) -> None:
    if hub.has_listeners(event.id):
        await hub.broadcast(
            event.id,
            "participants.count",
            {"participants": await participant_count(session, event)},
        )


async def notify_attempt_completed(event_id: uuid.UUID) -> None:
    """Aviso anónimo inmediato y estadísticas agrupadas con antirrebote."""
    await hub.broadcast(
        event_id,
        "activity.notice",
        {"message": "¡Alguien acaba de terminar su conversación!"},
    )
    hub.schedule(event_id, get_settings().stats_debounce_seconds, lambda: _push_stats(event_id))


async def push_snapshot(event_id: uuid.UUID, message_type: str = "snapshot") -> None:
    """Envía el estado completo a las pantallas Live (tras un control del panel admin).

    message_type indica qué cambió (event.status, screen.change, question.active, demo.mode);
    el contenido siempre es el estado completo, así la pantalla nunca queda desincronizada.
    """
    if not hub.has_listeners(event_id):
        return
    async with get_sessionmaker()() as session:
        event = await session.get(Event, event_id, options=[selectinload(Event.school)])
        if event is None:
            return
        await hub.broadcast(event_id, message_type, await build_snapshot(session, event))
