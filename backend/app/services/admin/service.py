"""Operaciones del panel admin sobre instituciones y eventos."""

import uuid
from dataclasses import dataclass

from sqlalchemy import delete, func, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.core.errors import AppError
from app.core.security import hash_token, new_event_code, new_token
from app.models import (
    Activity,
    Event,
    EventResult,
    Participant,
    ParticipationAttempt,
    Question,
    School,
)
from app.models.base import utcnow
from app.models.enums import AttemptStatus, EventStatus, LiveScreen
from app.schemas.admin import EventCreate, EventUpdate, LiveControlRequest
from app.services.demo import clear_demo_data, has_demo_data, simulate_participants
from app.services.public_url import public_base_url
from app.services.stats.service import refresh_event_results


def live_url(event: Event, token: str) -> str:
    # El token va en el fragmento (#k=): el navegador no lo envía al servidor ni queda en logs.
    return f"{public_base_url()}/live/{event.id}#k={token}"


async def list_schools(session: AsyncSession) -> list[School]:
    return list(await session.scalars(select(School).order_by(School.name)))


async def create_school(session: AsyncSession, name: str, city: str | None) -> School:
    school = School(name=name.strip(), city=(city or "").strip() or None)
    session.add(school)
    await session.commit()
    return school


async def get_event(session: AsyncSession, event_id: uuid.UUID) -> Event:
    event = await session.scalar(
        select(Event).options(selectinload(Event.school)).where(Event.id == event_id)
    )
    if event is None:
        raise AppError(404, "EVENT_NOT_FOUND", "No encontramos ese evento.")
    return event


async def event_questions(session: AsyncSession, event: Event) -> list[Question]:
    return list(
        await session.scalars(
            select(Question)
            .where(Question.activity_id == event.activity_id)
            .order_by(Question.position)
        )
    )


async def list_events(session: AsyncSession) -> list[tuple[Event, int]]:
    real = (
        select(func.count())
        .select_from(Participant)
        .where(Participant.event_id == Event.id, Participant.is_demo.is_(False))
        .scalar_subquery()
    )
    rows = await session.execute(
        select(Event, real)
        .options(selectinload(Event.school))
        .order_by(Event.event_date.desc(), Event.name)
    )
    return [(event, int(count or 0)) for event, count in rows]


async def _default_activity(session: AsyncSession) -> Activity:
    """El prototipo usa la actividad de demostración (las 10 preguntas del seed)."""
    activity = await session.scalar(select(Activity).order_by(Activity.created_at.desc()).limit(1))
    if activity is None:
        raise AppError(409, "NO_ACTIVITY", "No hay preguntas cargadas. Ejecuta: python -m app.seed")
    return activity


async def create_event(session: AsyncSession, data: EventCreate) -> tuple[Event, str]:
    school = await session.get(School, data.school_id)
    if school is None:
        raise AppError(404, "SCHOOL_NOT_FOUND", "No encontramos esa institución.")
    activity = await _default_activity(session)
    token = new_token()
    event = Event(
        school=school,
        activity_id=activity.id,
        name=data.name.strip(),
        description=data.description.strip(),
        event_date=data.event_date,
        status=EventStatus.DRAFT,
        code=await _unique_event_code(session),
        live_token_hash=hash_token(token),
        max_attempts=data.max_attempts,
        cooldown_minutes=data.cooldown_minutes,
        stats_threshold=data.stats_threshold,
        duo_enabled=data.duo_enabled,
        romantic_modes_enabled=data.romantic_modes_enabled,
        max_duos_per_device=data.max_duos_per_device,
        voice_ai_enabled=data.voice_ai_enabled,
        retention_days=data.retention_days,
    )
    session.add(event)
    await session.commit()
    return await get_event(session, event.id), token


async def _unique_event_code(session: AsyncSession) -> str:
    for _ in range(10):
        code = new_event_code()
        if await session.scalar(select(Event.id).where(Event.code == code)) is None:
            return code
    raise AppError(503, "CODE_UNAVAILABLE", "No pudimos generar un código. Intenta de nuevo.")


async def update_event(session: AsyncSession, event: Event, data: EventUpdate) -> Event:
    for field, value in data.model_dump(exclude_unset=True).items():
        if value is None:
            continue
        if isinstance(value, str):
            value = value.strip()
        setattr(event, field, value)
    await session.commit()
    return event


async def set_status(session: AsyncSession, event: Event, status: EventStatus) -> Event:
    now = utcnow()
    if status == EventStatus.ACTIVE and event.started_at is None:
        event.started_at = now
    if status == EventStatus.FINISHED:
        event.finished_at = now
    elif event.status == EventStatus.FINISHED:
        event.finished_at = None
    event.status = status
    await session.commit()
    return event


async def control_live(session: AsyncSession, event: Event, data: LiveControlRequest) -> Event:
    if data.screen is not None:
        event.live_screen = data.screen
    if data.clear_active_question:
        event.active_question_id = None
    elif data.active_question_id is not None:
        valid = await session.scalar(
            select(Question.id).where(
                Question.id == data.active_question_id, Question.activity_id == event.activity_id
            )
        )
        if valid is None:
            raise AppError(404, "QUESTION_NOT_FOUND", "Esa pregunta no es de este evento.")
        event.active_question_id = data.active_question_id
        if data.screen is None:
            event.live_screen = LiveScreen.QUESTION_RESULTS
    await session.commit()
    return event


async def set_demo_mode(session: AsyncSession, event: Event, enabled: bool) -> Event:
    if enabled and not await has_demo_data(session, event):
        await simulate_participants(session, event)
    event.demo_mode = enabled
    await session.commit()
    await refresh_event_results(session, event)
    return event


async def reset_demo(session: AsyncSession, event: Event) -> Event:
    """Reinicia la demostración: datos simulados nuevos y Live en la bienvenida."""
    await clear_demo_data(session, event)
    await simulate_participants(session, event)
    event.live_screen = LiveScreen.WELCOME
    event.active_question_id = None
    await session.commit()
    await refresh_event_results(session, event)
    return event


async def new_live_link(session: AsyncSession, event: Event) -> str:
    token = new_token()
    event.live_token_hash = hash_token(token)
    await session.commit()
    return live_url(event, token)


async def regenerate_code(session: AsyncSession, event: Event) -> Event:
    """Código nuevo: el QR anterior deja de funcionar."""
    event.code = await _unique_event_code(session)
    await session.commit()
    return event


async def delete_event_data(session: AsyncSession, event: Event, confirm_code: str) -> int:
    """Borra participantes, intentos, respuestas, dúos y agregados del evento (reales y demo)."""
    if confirm_code.strip().upper() != event.code:
        raise AppError(422, "CONFIRM_CODE_MISMATCH", "El código no coincide. No se borró nada.")
    count = int(
        await session.scalar(
            select(func.count()).select_from(Participant).where(Participant.event_id == event.id)
        )
        or 0
    )
    await session.execute(delete(Participant).where(Participant.event_id == event.id))
    await session.execute(delete(EventResult).where(EventResult.event_id == event.id))
    event.active_question_id = None
    event.live_screen = LiveScreen.WELCOME
    event.demo_mode = False
    await session.commit()
    return count


@dataclass(frozen=True)
class Counts:
    participants: int
    completed_attempts: int
    real_participants: int


async def counts(session: AsyncSession, event: Event) -> Counts:
    shown = await session.scalar(
        select(func.count())
        .select_from(Participant)
        .where(Participant.event_id == event.id, Participant.is_demo.is_(event.demo_mode))
    )
    real = await session.scalar(
        select(func.count())
        .select_from(Participant)
        .where(Participant.event_id == event.id, Participant.is_demo.is_(False))
    )
    completed = await session.scalar(
        select(func.count())
        .select_from(ParticipationAttempt)
        .where(
            ParticipationAttempt.event_id == event.id,
            ParticipationAttempt.status == AttemptStatus.COMPLETED,
            ParticipationAttempt.is_demo.is_(event.demo_mode),
        )
    )
    return Counts(int(shown or 0), int(completed or 0), int(real or 0))
