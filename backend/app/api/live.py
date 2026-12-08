"""Pantalla Live: QR protegido por token y WebSocket de solo lectura.

El token de Live viaja en el fragmento de la URL (#k=...), así no queda en logs.
El navegador lo envía en la cabecera X-Live-Token (QR) o en el primer mensaje del
WebSocket ({"type": "auth", "token": "..."}), nunca en la query string.
"""

import asyncio
import contextlib
import uuid
from typing import Annotated

from fastapi import APIRouter, Header, Response, WebSocket, WebSocketDisconnect, status

from app.api.deps import SessionDep
from app.core.db import get_sessionmaker
from app.core.errors import AppError
from app.schemas.public import ErrorResponse
from app.services.events import get_event_for_live, join_url
from app.services.live.hub import envelope, hub
from app.services.live.updates import build_snapshot
from app.services.qr.service import qr_png, qr_svg

router = APIRouter(prefix="/api/v1/live", tags=["live"])
ws_router = APIRouter()

AUTH_TIMEOUT_SECONDS = 5.0


@router.get(
    "/{event_id}/qr.svg",
    response_class=Response,
    responses={200: {"content": {"image/svg+xml": {}}}, 401: {"model": ErrorResponse}},
)
async def live_qr_svg(
    event_id: uuid.UUID, session: SessionDep, x_live_token: Annotated[str, Header()] = ""
) -> Response:
    event = await get_event_for_live(session, event_id, x_live_token)
    return Response(
        qr_svg(join_url(event)),
        media_type="image/svg+xml",
        headers={"Cache-Control": "no-store"},
    )


@router.get(
    "/{event_id}/qr.png",
    response_class=Response,
    responses={200: {"content": {"image/png": {}}}, 401: {"model": ErrorResponse}},
)
async def live_qr_png(
    event_id: uuid.UUID, session: SessionDep, x_live_token: Annotated[str, Header()] = ""
) -> Response:
    event = await get_event_for_live(session, event_id, x_live_token)
    return Response(
        qr_png(join_url(event)),
        media_type="image/png",
        headers={
            "Cache-Control": "no-store",
            "Content-Disposition": f'attachment; filename="softlove-{event.code}.png"',
        },
    )


@ws_router.websocket("/ws/live/{event_id}")
async def live_socket(ws: WebSocket, event_id: uuid.UUID) -> None:
    await ws.accept()
    try:
        first = await asyncio.wait_for(ws.receive_json(), timeout=AUTH_TIMEOUT_SECONDS)
    except (TimeoutError, WebSocketDisconnect, ValueError):
        # Si la pantalla ya se desconectó, cerrar de nuevo no es un error.
        with contextlib.suppress(RuntimeError, WebSocketDisconnect):
            await ws.close(code=status.WS_1008_POLICY_VIOLATION)
        return

    token = first.get("token") if isinstance(first, dict) and first.get("type") == "auth" else None
    async with get_sessionmaker()() as session:
        try:
            event = await get_event_for_live(session, event_id, str(token or ""))
        except AppError:
            with contextlib.suppress(RuntimeError, WebSocketDisconnect):
                await ws.send_json(envelope("error", {"code": "LIVE_TOKEN_INVALID"}))
                await ws.close(code=status.WS_1008_POLICY_VIOLATION)
            return
        snapshot = await build_snapshot(session, event)

    hub.add(event_id, ws)
    try:
        await ws.send_json(envelope("snapshot", snapshot))
        while True:
            # La pantalla no envía órdenes; solo se mantiene viva la conexión.
            await ws.receive_text()
    except WebSocketDisconnect:
        pass
    finally:
        hub.remove(event_id, ws)
