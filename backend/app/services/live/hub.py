"""Conexiones WebSocket de la pantalla Live y difusión de mensajes.

Vive en memoria de un solo proceso (un worker de uvicorn). Para producción
se reemplazaría por Redis pub/sub.
"""

import asyncio
import contextlib
import logging
import uuid
from collections import defaultdict
from collections.abc import Awaitable, Callable
from typing import Any

from fastapi import WebSocket

from app.models.base import utcnow

log = logging.getLogger(__name__)


def envelope(message_type: str, payload: dict[str, Any]) -> dict[str, Any]:
    return {"type": message_type, "payload": payload, "ts": utcnow().isoformat()}


class LiveHub:
    def __init__(self) -> None:
        self._connections: dict[uuid.UUID, set[WebSocket]] = defaultdict(set)
        self._pending: dict[uuid.UUID, asyncio.Task[None]] = {}

    def add(self, event_id: uuid.UUID, ws: WebSocket) -> None:
        self._connections[event_id].add(ws)

    def remove(self, event_id: uuid.UUID, ws: WebSocket) -> None:
        conns = self._connections.get(event_id)
        if conns is not None:
            conns.discard(ws)
            if not conns:
                self._connections.pop(event_id, None)

    def has_listeners(self, event_id: uuid.UUID) -> bool:
        return bool(self._connections.get(event_id))

    async def broadcast(
        self, event_id: uuid.UUID, message_type: str, payload: dict[str, Any]
    ) -> None:
        message = envelope(message_type, payload)
        for ws in list(self._connections.get(event_id, ())):
            try:
                await ws.send_json(message)
            except Exception:  # la pantalla se desconectó en medio del envío
                self.remove(event_id, ws)

    def schedule(
        self, event_id: uuid.UUID, delay: float, job: Callable[[], Awaitable[None]]
    ) -> None:
        """Agrupa varios avisos seguidos en una sola ejecución (antirrebote)."""
        if event_id in self._pending and not self._pending[event_id].done():
            return

        async def runner() -> None:
            try:
                await asyncio.sleep(delay)
                await job()
            except Exception:
                log.exception("Fallo al actualizar Live")
            finally:
                self._pending.pop(event_id, None)

        self._pending[event_id] = asyncio.create_task(runner())

    async def shutdown(self) -> None:
        for task in list(self._pending.values()):
            task.cancel()
            with contextlib.suppress(asyncio.CancelledError):
                await task
        self._pending.clear()


hub = LiveHub()
