"""Motor y sesiones asíncronas de SQLAlchemy."""

from collections.abc import AsyncIterator

from sqlalchemy.ext.asyncio import (
    AsyncEngine,
    AsyncSession,
    async_sessionmaker,
    create_async_engine,
)
from sqlalchemy.pool import NullPool

from app.core.config import get_settings

_engine: AsyncEngine | None = None
_sessionmaker: async_sessionmaker[AsyncSession] | None = None


def get_engine() -> AsyncEngine:
    global _engine, _sessionmaker
    if _engine is None:
        settings = get_settings()
        # PostgreSQL local (Docker) no usa SSL; en Windows, intentar SSL puede cortar la conexión.
        connect_args = {"ssl": settings.database_ssl}
        if settings.environment == "test":
            # En pruebas cada conexión se abre y se cierra: así no se comparte entre bucles.
            _engine = create_async_engine(
                settings.database_url, poolclass=NullPool, connect_args=connect_args
            )
        else:
            _engine = create_async_engine(
                settings.database_url, pool_pre_ping=True, connect_args=connect_args
            )
        _sessionmaker = async_sessionmaker(_engine, expire_on_commit=False)
    return _engine


def get_sessionmaker() -> async_sessionmaker[AsyncSession]:
    get_engine()
    assert _sessionmaker is not None
    return _sessionmaker


async def dispose_engine() -> None:
    global _engine, _sessionmaker
    if _engine is not None:
        await _engine.dispose()
    _engine = None
    _sessionmaker = None


async def get_session() -> AsyncIterator[AsyncSession]:
    async with get_sessionmaker()() as session:
        yield session
