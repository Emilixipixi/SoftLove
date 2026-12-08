"""Rutas públicas: consultar un evento por código e ingresar con consentimiento."""

from fastapi import APIRouter, Request

from app.api.deps import SessionDep
from app.core.ratelimit import limiter
from app.schemas.public import ErrorResponse, JoinRequest, JoinResponse, PublicEvent
from app.services.attempts.service import register_participant
from app.services.events import get_event_by_code
from app.services.live.updates import notify_participant_joined

router = APIRouter(prefix="/api/v1/public", tags=["public"])

_ERRORS: dict[int | str, dict[str, object]] = {
    404: {"model": ErrorResponse},
    409: {"model": ErrorResponse},
}


@router.get("/events/{code}", response_model=PublicEvent, responses=_ERRORS)
@limiter.limit("60/minute")
async def read_event(request: Request, code: str, session: SessionDep) -> PublicEvent:
    event = await get_event_by_code(session, code)
    return PublicEvent(
        name=event.name,
        school=event.school.name,
        description=event.description,
        status=event.status,
        duo_enabled=event.duo_enabled,
        voice_ai_enabled=event.voice_ai_enabled,
        demo_mode=event.demo_mode,
        max_attempts=event.max_attempts,
        cooldown_minutes=event.cooldown_minutes,
        retention_days=event.retention_days,
    )


@router.post(
    "/events/{code}/participants", response_model=JoinResponse, status_code=201, responses=_ERRORS
)
@limiter.limit("20/minute")
async def join_event(
    request: Request, code: str, body: JoinRequest, session: SessionDep
) -> JoinResponse:
    event = await get_event_by_code(session, code)
    participant, token = await register_participant(session, event)
    await notify_participant_joined(session, event)
    return JoinResponse(token=token, expires_at=participant.expires_at)
