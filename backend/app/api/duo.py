"""Modo Dúo para el participante (consulta cada 2 s desde el teléfono)."""

import uuid

from fastapi import APIRouter, Request

from app.api.deps import ParticipantDep, SessionDep
from app.core.ratelimit import limiter, participant_key
from app.schemas.public import DuoJoinRequest, DuoOut, DuoResultOut, ErrorResponse
from app.services.duo.service import (
    DuoView,
    cancel_duo,
    confirm_duo,
    create_duo,
    join_duo,
    read_duo,
)

router = APIRouter(prefix="/api/v1/participant/duo", tags=["duo"])

_ERRORS: dict[int | str, dict[str, object]] = {
    401: {"model": ErrorResponse},
    404: {"model": ErrorResponse},
    409: {"model": ErrorResponse},
    429: {"model": ErrorResponse},
}


def _out(view: DuoView) -> DuoOut:
    return DuoOut(
        id=view.id,
        status=view.status.value,
        role=view.role,
        code=view.code,
        expires_at=view.expires_at,
        partner_joined=view.partner_joined,
        me_confirmed=view.me_confirmed,
        partner_confirmed=view.partner_confirmed,
        result=DuoResultOut.model_validate(view.result) if view.result else None,
    )


@router.post("", response_model=DuoOut, status_code=201, responses=_ERRORS)
@limiter.limit("20/minute", key_func=participant_key)
async def new_duo(request: Request, ctx: ParticipantDep, session: SessionDep) -> DuoOut:
    return _out(await create_duo(session, ctx.participant, ctx.event))


@router.post("/join", response_model=DuoOut, responses=_ERRORS)
# Pocos intentos por minuto: evita adivinar códigos.
@limiter.limit("10/minute", key_func=participant_key)
async def join(
    request: Request, body: DuoJoinRequest, ctx: ParticipantDep, session: SessionDep
) -> DuoOut:
    return _out(await join_duo(session, ctx.participant, ctx.event, body.code))


@router.get("/{duo_id}", response_model=DuoOut, responses=_ERRORS)
async def read(duo_id: uuid.UUID, ctx: ParticipantDep, session: SessionDep) -> DuoOut:
    return _out(await read_duo(session, ctx.participant, duo_id))


@router.post("/{duo_id}/confirm", response_model=DuoOut, responses=_ERRORS)
async def confirm(duo_id: uuid.UUID, ctx: ParticipantDep, session: SessionDep) -> DuoOut:
    return _out(await confirm_duo(session, ctx.participant, duo_id))


@router.post("/{duo_id}/cancel", response_model=DuoOut, responses=_ERRORS)
async def cancel(duo_id: uuid.UUID, ctx: ParticipantDep, session: SessionDep) -> DuoOut:
    return _out(await cancel_duo(session, ctx.participant, duo_id))
