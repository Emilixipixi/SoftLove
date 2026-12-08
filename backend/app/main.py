"""Aplicación FastAPI de SoftLove."""

import asyncio
import contextlib
import logging
from collections.abc import AsyncIterator
from contextlib import asynccontextmanager

from fastapi import FastAPI
from slowapi.errors import RateLimitExceeded
from starlette.requests import Request
from starlette.responses import JSONResponse

from app.api import admin, admin_data, duo, live, participant, public, screen_duo, turns, voice
from app.core.config import get_settings
from app.core.db import dispose_engine
from app.core.errors import register_error_handlers
from app.core.logging import configure_logging
from app.core.ratelimit import limiter
from app.services.live.hub import hub
from app.services.public_url import tunnel_watch_loop, wants_detection
from app.services.retention import retention_loop


@asynccontextmanager
async def lifespan(_: FastAPI) -> AsyncIterator[None]:
    configure_logging()
    _warn_insecure_settings()
    background: list[asyncio.Task[None]] = []
    if get_settings().environment != "test":
        background.append(asyncio.create_task(retention_loop()))
        if wants_detection():
            background.append(asyncio.create_task(tunnel_watch_loop()))
    yield
    for task in background:
        task.cancel()
        with contextlib.suppress(asyncio.CancelledError):
            await task
    await hub.shutdown()
    await dispose_engine()


def _rate_limited(_: Request, __: Exception) -> JSONResponse:
    return JSONResponse(
        status_code=429,
        content={
            "error": {
                "code": "RATE_LIMITED",
                "message": "Demasiadas solicitudes. Espera un momento.",
                "details": {},
            }
        },
    )


def _warn_insecure_settings() -> None:
    settings = get_settings()
    log = logging.getLogger("app")
    if len(settings.jwt_secret) < 32 or "cambia" in settings.jwt_secret:
        log.warning(
            "JWT_SECRET es corto o es el de ejemplo. Genera uno con: "
            'python -c "import secrets; print(secrets.token_urlsafe(48))"'
        )
    if "cambia" in settings.seed_admin_password:
        log.warning(
            "SEED_ADMIN_PASSWORD es la de ejemplo: cámbiala en .env antes de una demo real."
        )


def create_app() -> FastAPI:
    settings = get_settings()
    app = FastAPI(
        title="SoftLove API",
        version="0.2.0",
        lifespan=lifespan,
        docs_url="/api/docs" if settings.environment != "production" else None,
        openapi_url="/api/openapi.json",
    )
    app.state.limiter = limiter
    app.add_exception_handler(RateLimitExceeded, _rate_limited)
    register_error_handlers(app)

    app.include_router(public.router)
    app.include_router(participant.router)
    app.include_router(turns.router)
    app.include_router(voice.router)
    app.include_router(duo.router)
    app.include_router(admin.router)
    app.include_router(admin_data.router)
    app.include_router(screen_duo.router)
    app.include_router(live.router)
    app.include_router(live.ws_router)

    @app.get("/api/health", tags=["health"])
    async def health() -> dict[str, str]:
        return {"status": "ok"}

    return app


app = create_app()
