"""Autenticación del panel admin: JWT corto (HS256) firmado con JWT_SECRET."""

import uuid
from datetime import timedelta
from typing import Annotated

import jwt
from fastapi import Depends, Header
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import get_settings
from app.core.db import get_session
from app.core.errors import AppError
from app.core.security import verify_password
from app.models import Administrator
from app.models.base import utcnow

ALGORITHM = "HS256"
TOKEN_TYPE = "admin"  # noqa: S105 (tipo de token, no una contraseña)


def create_admin_token(admin: Administrator) -> tuple[str, int]:
    settings = get_settings()
    now = utcnow()
    expires = timedelta(minutes=settings.jwt_expires_minutes)
    payload = {
        "sub": str(admin.id),
        "typ": TOKEN_TYPE,
        "iat": int(now.timestamp()),
        "exp": int((now + expires).timestamp()),
    }
    token = jwt.encode(payload, settings.jwt_secret, algorithm=ALGORITHM)
    return token, int(expires.total_seconds())


def _unauthorized() -> AppError:
    return AppError(401, "ADMIN_UNAUTHORIZED", "Tu sesión venció. Vuelve a iniciar sesión.")


async def authenticate(session: AsyncSession, username: str, password: str) -> Administrator:
    admin = await session.scalar(
        select(Administrator).where(Administrator.username == username.strip())
    )
    # Mismo mensaje para usuario inexistente o contraseña incorrecta.
    if admin is None or not admin.is_active or not verify_password(admin.password_hash, password):
        raise AppError(401, "INVALID_CREDENTIALS", "Usuario o contraseña incorrectos.")
    admin.last_login_at = utcnow()
    await session.commit()
    return admin


async def current_admin(
    session: Annotated[AsyncSession, Depends(get_session)],
    authorization: Annotated[str, Header()] = "",
) -> Administrator:
    scheme, _, token = authorization.partition(" ")
    if scheme.lower() != "bearer" or not token:
        raise _unauthorized()
    try:
        payload = jwt.decode(token, get_settings().jwt_secret, algorithms=[ALGORITHM])
        admin_id = uuid.UUID(str(payload.get("sub")))
    except (jwt.PyJWTError, ValueError):
        raise _unauthorized() from None
    if payload.get("typ") != TOKEN_TYPE:
        raise _unauthorized()
    admin = await session.get(Administrator, admin_id)
    if admin is None or not admin.is_active:
        raise _unauthorized()
    return admin


AdminDep = Annotated[Administrator, Depends(current_admin)]
