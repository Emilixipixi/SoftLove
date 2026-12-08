"""Modo Dúo: dos estudiantes que lo eligen juntos comparan su afinidad de amistad.

Flujo: A genera un código (6 caracteres, 10 minutos, un solo uso), B lo ingresa, ambos
confirman y el backend calcula. Cualquiera puede cancelar. El sistema nunca busca ni sugiere
a otra persona: sin código compartido en persona no hay comparación.
El resultado solo lo ven esos dos dispositivos; nunca va a Live ni al panel admin.
"""

import uuid
from dataclasses import dataclass
from datetime import datetime
from typing import Any, Literal

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.errors import AppError
from app.models import (
    DuoSession,
    Event,
    Option,
    Participant,
    Question,
    Response,
)
from app.models.base import utcnow
from app.models.enums import DuoStatus
from app.services.compatibility.affinity import Answer, compute_affinity
from app.services.duo.rules import (
    DUO_TTL,
    OPEN_STATUSES,
    cancel_open,
    check_event,
    check_limit,
    expire_old,
    involves,
    latest_attempt,
    unique_code,
)

Role = Literal["host", "guest"]


@dataclass(frozen=True)
class DuoView:
    id: uuid.UUID
    status: DuoStatus
    role: Role
    code: str | None
    expires_at: datetime
    partner_joined: bool
    me_confirmed: bool
    partner_confirmed: bool
    result: dict[str, Any] | None


def normalize_duo_code(raw: str) -> str:
    return "".join(ch for ch in raw.upper() if ch.isalnum())


def _view(duo: DuoSession, participant_id: uuid.UUID) -> DuoView:
    role: Role = "host" if duo.host_participant_id == participant_id else "guest"
    mine = duo.host_confirmed_at if role == "host" else duo.guest_confirmed_at
    theirs = duo.guest_confirmed_at if role == "host" else duo.host_confirmed_at
    return DuoView(
        id=duo.id,
        status=duo.status,
        role=role,
        code=duo.code if role == "host" and duo.status == DuoStatus.WAITING else None,
        expires_at=duo.expires_at,
        partner_joined=duo.guest_participant_id is not None,
        me_confirmed=mine is not None,
        partner_confirmed=theirs is not None,
        # El resultado solo existe para estos dos dispositivos, y solo cuando ambos aceptaron.
        result=duo.result if duo.status == DuoStatus.COMPLETED else None,
    )


async def create_duo(session: AsyncSession, participant: Participant, event: Event) -> DuoView:
    check_event(event)
    attempt = await latest_attempt(session, participant)
    await check_limit(session, participant, event)
    await expire_old(session, event.id)
    await cancel_open(session, participant.id)
    duo = DuoSession(
        event_id=event.id,
        code=await unique_code(session),
        host_participant_id=participant.id,
        host_attempt_id=attempt.id,
        status=DuoStatus.WAITING,
        expires_at=utcnow() + DUO_TTL,
    )
    session.add(duo)
    await session.commit()
    return _view(duo, participant.id)


async def join_duo(
    session: AsyncSession, participant: Participant, event: Event, raw_code: str
) -> DuoView:
    check_event(event)
    attempt = await latest_attempt(session, participant)
    await expire_old(session, event.id)
    code = normalize_duo_code(raw_code)
    duo = await session.scalar(
        select(DuoSession)
        .where(
            DuoSession.event_id == event.id,
            DuoSession.code == code,
            DuoSession.status == DuoStatus.WAITING,
        )
        .with_for_update()
    )
    # Mismo mensaje para código inexistente, vencido o usado: no da pistas.
    if duo is None:
        await session.commit()
        raise AppError(404, "DUO_NOT_FOUND", "Ese código no existe o ya venció. Pide uno nuevo.")
    if duo.host_participant_id == participant.id:
        raise AppError(409, "DUO_SELF", "Ese es tu propio código. Compártelo con tu amigo.")
    await check_limit(session, participant, event)
    await cancel_open(session, participant.id)
    duo.guest_participant_id = participant.id
    duo.guest_attempt_id = attempt.id
    duo.status = DuoStatus.PENDING_CONFIRMATION
    await session.commit()
    return _view(duo, participant.id)


async def _get_for(
    session: AsyncSession, participant: Participant, duo_id: uuid.UUID, lock: bool = False
) -> DuoSession:
    query = select(DuoSession).where(DuoSession.id == duo_id, involves(participant.id))
    if lock:
        query = query.with_for_update()
    duo = await session.scalar(query)
    if duo is None:
        raise AppError(404, "DUO_NOT_FOUND", "No encontramos esa comparación.")
    if duo.status in OPEN_STATUSES and duo.expires_at <= utcnow():
        duo.status = DuoStatus.EXPIRED
    return duo


async def read_duo(session: AsyncSession, participant: Participant, duo_id: uuid.UUID) -> DuoView:
    duo = await _get_for(session, participant, duo_id)
    await session.commit()
    return _view(duo, participant.id)


async def _answers(session: AsyncSession, attempt_id: uuid.UUID) -> list[Answer]:
    rows = await session.execute(
        select(Question, Option)
        .join(Response, Response.question_id == Question.id)
        .join(Option, Option.id == Response.option_id)
        .where(Response.attempt_id == attempt_id)
    )
    return [
        Answer(
            question_id=str(q.id),
            position=q.position,
            category=q.category,
            weight=q.weight,
            option_id=str(o.id),
            option_label=o.label,
            option_icon=o.icon,
            affinity_tags=tuple(o.affinity_tags),
        )
        for q, o in rows
    ]


async def confirm_duo(
    session: AsyncSession, participant: Participant, duo_id: uuid.UUID
) -> DuoView:
    duo = await _get_for(session, participant, duo_id, lock=True)
    if duo.status != DuoStatus.PENDING_CONFIRMATION:
        await session.commit()
        raise AppError(
            409, "DUO_NOT_PENDING", "Esta comparación ya no está esperando confirmación."
        )
    now = utcnow()
    if duo.host_participant_id == participant.id:
        duo.host_confirmed_at = duo.host_confirmed_at or now
    else:
        duo.guest_confirmed_at = duo.guest_confirmed_at or now
    if duo.host_confirmed_at and duo.guest_confirmed_at and duo.guest_attempt_id:
        result = compute_affinity(
            await _answers(session, duo.host_attempt_id),
            await _answers(session, duo.guest_attempt_id),
        )
        duo.result = result.as_dict()
        duo.status = DuoStatus.COMPLETED
    await session.commit()
    return _view(duo, participant.id)


async def cancel_duo(session: AsyncSession, participant: Participant, duo_id: uuid.UUID) -> DuoView:
    duo = await _get_for(session, participant, duo_id, lock=True)
    if duo.status in OPEN_STATUSES:
        duo.status = DuoStatus.CANCELLED
    await session.commit()
    return _view(duo, participant.id)


async def count_completed_duos(session: AsyncSession, event_id: uuid.UUID) -> int:
    """Solo un número para el panel admin: nunca quién ni con quién."""
    value = await session.scalar(
        select(func.count())
        .select_from(DuoSession)
        .where(DuoSession.event_id == event_id, DuoSession.status == DuoStatus.COMPLETED)
    )
    return int(value or 0)
