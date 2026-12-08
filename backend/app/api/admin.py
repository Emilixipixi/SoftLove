"""Panel admin (requiere iniciar sesión). Solo datos agregados, con el umbral aplicado.

Cada control de presentación se difunde por WebSocket a las pantallas Live del evento.
"""

import logging
import uuid

from fastapi import APIRouter, Request

from app.api.deps import SessionDep
from app.core.auth import AdminDep, authenticate, create_admin_token
from app.core.ratelimit import limiter
from app.models import Event
from app.models.enums import EventStatus
from app.schemas.admin import (
    AdminMeOut,
    AdminQuestionOut,
    DemoRequest,
    EventCreate,
    EventCreatedOut,
    EventDetailOut,
    EventSummaryOut,
    EventUpdate,
    LiveControlRequest,
    LoginRequest,
    SchoolIn,
    SchoolOut,
    StatusRequest,
    TokenOut,
)
from app.schemas.public import ErrorResponse
from app.services.admin import service
from app.services.events import join_url
from app.services.live.updates import push_snapshot

log = logging.getLogger(__name__)

router = APIRouter(prefix="/api/v1/admin", tags=["admin"])

ADMIN_ERRORS: dict[int | str, dict[str, object]] = {
    401: {"model": ErrorResponse},
    404: {"model": ErrorResponse},
    409: {"model": ErrorResponse},
    422: {"model": ErrorResponse},
}


@router.post("/auth/login", response_model=TokenOut, responses=ADMIN_ERRORS)
@limiter.limit("10/minute")
async def login(request: Request, body: LoginRequest, session: SessionDep) -> TokenOut:
    admin = await authenticate(session, body.username, body.password)
    token, expires_in = create_admin_token(admin)
    return TokenOut(access_token=token, expires_in=expires_in, username=admin.username)


@router.get("/auth/me", response_model=AdminMeOut, responses=ADMIN_ERRORS)
async def me(admin: AdminDep) -> AdminMeOut:
    return AdminMeOut(username=admin.username)


@router.get("/schools", response_model=list[SchoolOut], responses=ADMIN_ERRORS)
async def schools(admin: AdminDep, session: SessionDep) -> list[SchoolOut]:
    return [
        SchoolOut(id=s.id, name=s.name, city=s.city, is_demo=s.is_demo)
        for s in await service.list_schools(session)
    ]


@router.post("/schools", response_model=SchoolOut, status_code=201, responses=ADMIN_ERRORS)
async def new_school(body: SchoolIn, admin: AdminDep, session: SessionDep) -> SchoolOut:
    school = await service.create_school(session, body.name, body.city)
    return SchoolOut(id=school.id, name=school.name, city=school.city, is_demo=school.is_demo)


@router.get("/events", response_model=list[EventSummaryOut], responses=ADMIN_ERRORS)
async def events(admin: AdminDep, session: SessionDep) -> list[EventSummaryOut]:
    return [
        EventSummaryOut(
            id=e.id,
            name=e.name,
            school=e.school.name,
            event_date=e.event_date,
            status=e.status,
            code=e.code,
            demo_mode=e.demo_mode,
            participants=count,
        )
        for e, count in await service.list_events(session)
    ]


async def _detail(session: SessionDep, event: Event) -> EventDetailOut:
    questions = await service.event_questions(session, event)
    return EventDetailOut(
        id=event.id,
        school_id=event.school_id,
        school=event.school.name,
        name=event.name,
        description=event.description,
        event_date=event.event_date,
        status=event.status,
        code=event.code,
        join_url=join_url(event),
        demo_mode=event.demo_mode,
        live_screen=event.live_screen,
        active_question_id=event.active_question_id,
        started_at=event.started_at,
        finished_at=event.finished_at,
        max_attempts=event.max_attempts,
        cooldown_minutes=event.cooldown_minutes,
        stats_threshold=event.stats_threshold,
        duo_enabled=event.duo_enabled,
        romantic_modes_enabled=event.romantic_modes_enabled,
        max_duos_per_device=event.max_duos_per_device,
        voice_ai_enabled=event.voice_ai_enabled,
        retention_days=event.retention_days,
        questions=[
            AdminQuestionOut(id=q.id, position=q.position, label=q.live_label) for q in questions
        ],
    )


@router.post("/events", response_model=EventCreatedOut, status_code=201, responses=ADMIN_ERRORS)
async def new_event(body: EventCreate, admin: AdminDep, session: SessionDep) -> EventCreatedOut:
    event, token = await service.create_event(session, body)
    log.info("Panel: evento %s creado", event.id)
    detail = await _detail(session, event)
    return EventCreatedOut(**detail.model_dump(), live_url=service.live_url(event, token))


@router.get("/events/{event_id}", response_model=EventDetailOut, responses=ADMIN_ERRORS)
async def event_detail(event_id: uuid.UUID, admin: AdminDep, session: SessionDep) -> EventDetailOut:
    return await _detail(session, await service.get_event(session, event_id))


@router.patch("/events/{event_id}", response_model=EventDetailOut, responses=ADMIN_ERRORS)
async def edit_event(
    event_id: uuid.UUID, body: EventUpdate, admin: AdminDep, session: SessionDep
) -> EventDetailOut:
    event = await service.update_event(session, await service.get_event(session, event_id), body)
    log.info("Panel: configuración del evento %s actualizada", event.id)
    await push_snapshot(event.id)
    return await _detail(session, event)


@router.post("/events/{event_id}/status", response_model=EventDetailOut, responses=ADMIN_ERRORS)
async def change_status(
    event_id: uuid.UUID, body: StatusRequest, admin: AdminDep, session: SessionDep
) -> EventDetailOut:
    event = await service.get_event(session, event_id)
    event = await service.set_status(session, event, EventStatus(body.status))
    log.info("Panel: evento %s pasa a %s", event.id, event.status.value)
    await push_snapshot(event.id, "event.status")
    return await _detail(session, event)


@router.post("/events/{event_id}/live", response_model=EventDetailOut, responses=ADMIN_ERRORS)
async def live_control(
    event_id: uuid.UUID, body: LiveControlRequest, admin: AdminDep, session: SessionDep
) -> EventDetailOut:
    event = await service.control_live(session, await service.get_event(session, event_id), body)
    changed_question = body.active_question_id is not None or body.clear_active_question
    await push_snapshot(event.id, "question.active" if changed_question else "screen.change")
    return await _detail(session, event)


@router.post("/events/{event_id}/demo", response_model=EventDetailOut, responses=ADMIN_ERRORS)
async def demo_mode(
    event_id: uuid.UUID, body: DemoRequest, admin: AdminDep, session: SessionDep
) -> EventDetailOut:
    event = await service.set_demo_mode(
        session, await service.get_event(session, event_id), body.enabled
    )
    log.info(
        "Panel: modo demo %s en el evento %s", "activado" if body.enabled else "apagado", event.id
    )
    await push_snapshot(event.id, "demo.mode")
    return await _detail(session, event)


@router.post("/events/{event_id}/demo/reset", response_model=EventDetailOut, responses=ADMIN_ERRORS)
async def demo_reset(event_id: uuid.UUID, admin: AdminDep, session: SessionDep) -> EventDetailOut:
    event = await service.reset_demo(session, await service.get_event(session, event_id))
    log.info("Panel: demostración reiniciada en el evento %s", event.id)
    await push_snapshot(event.id)
    return await _detail(session, event)
