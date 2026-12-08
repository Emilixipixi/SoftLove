"""Carga los datos de demostración.

Uso (desde backend/):
    python -m app.seed                  crea la universidad demo, el evento y el admin
    python -m app.seed --reset          borra los datos demo y los crea de nuevo
    python -m app.seed --live-link      genera un enlace nuevo para la pantalla Live
    python -m app.seed --demo-mode on   muestra en Live los datos simulados (con insignia)
    python -m app.seed --demo-mode off  muestra en Live solo respuestas reales

El token de Live solo se muestra una vez: en la base de datos se guarda su hash.
"""

import argparse
import asyncio
from datetime import date

from sqlalchemy import delete, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.core.config import get_settings
from app.core.db import dispose_engine, get_sessionmaker
from app.core.security import hash_password, hash_token, new_event_code, new_token, verify_password
from app.models import (
    Activity,
    Administrator,
    Event,
    Option,
    Question,
    School,
)
from app.models.base import utcnow
from app.models.enums import EventStatus
from app.seed.questions import QUESTIONS
from app.services.demo import DEMO_PARTICIPANTS, simulate_participants
from app.services.public_url import public_base_url
from app.services.stats.service import refresh_event_results

DEMO_SCHOOL = "Universidad Demo"
# Nombre anterior (público de colegios): se renombra solo al correr el seed.
LEGACY_DEMO_SCHOOL = "Unidad Educativa Demo"


def _print_links(event: Event, live_token: str | None) -> None:
    base = public_base_url()
    print("")
    print(f"  Evento:          {event.name} ({event.status.value})")
    print(f"  Código:          {event.code}")
    print(f"  Estudiantes:     {base}/e/{event.code}")
    if live_token:
        print(f"  Pantalla Live:   {base}/live/{event.id}#k={live_token}")
        print("  (Guarda el enlace de Live: el token no se vuelve a mostrar.)")
    print(f"  Modo demo:       {'activado' if event.demo_mode else 'desactivado'}")
    print("")


async def _rename_legacy_school(session: AsyncSession) -> None:
    legacy = await session.scalar(
        select(School).where(School.name == LEGACY_DEMO_SCHOOL, School.is_demo.is_(True))
    )
    if legacy is not None:
        legacy.name = DEMO_SCHOOL
        print(f"Institución demo renombrada a {DEMO_SCHOOL}.")


async def _demo_event(session: AsyncSession) -> Event | None:
    return await session.scalar(
        select(Event)
        .join(School, School.id == Event.school_id)
        .where(School.name == DEMO_SCHOOL, School.is_demo.is_(True))
        .options(selectinload(Event.school))
    )


async def _create_questions(session: AsyncSession) -> Activity:
    activity = Activity(name="Afinidades — demo v1", is_demo=True)
    session.add(activity)
    await session.flush()
    for position, q in enumerate(QUESTIONS, start=1):
        question = Question(
            activity_id=activity.id,
            position=position,
            category=q.category,
            softbot_prompt=q.prompt,
            live_label=q.live_label,
            weight=q.weight,
        )
        session.add(question)
        await session.flush()
        for opt_pos, o in enumerate(q.options, start=1):
            session.add(
                Option(
                    question_id=question.id,
                    position=opt_pos,
                    label=o.label,
                    icon=o.icon,
                    keywords=o.keywords,
                    affinity_tags=o.affinity,
                    trait_tags=o.traits,
                )
            )
    await session.flush()
    return activity


async def _simulate_participants(session: AsyncSession, event: Event) -> None:
    """Participantes simulados, siempre con is_demo=True (nunca se mezclan con reales)."""
    await simulate_participants(session, event, DEMO_PARTICIPANTS)


async def _reset(session: AsyncSession) -> None:
    schools = list(await session.scalars(select(School).where(School.is_demo.is_(True))))
    for school in schools:
        await session.execute(delete(Event).where(Event.school_id == school.id))
        await session.delete(school)
    await session.execute(delete(Activity).where(Activity.is_demo.is_(True)))
    await session.commit()


async def _ensure_admin(session: AsyncSession) -> None:
    settings = get_settings()
    exists = await session.scalar(
        select(Administrator).where(Administrator.username == settings.seed_admin_username)
    )
    if exists is None:
        session.add(
            Administrator(
                username=settings.seed_admin_username,
                password_hash=hash_password(settings.seed_admin_password),
            )
        )
    elif not verify_password(exists.password_hash, settings.seed_admin_password):
        # Si cambiaste SEED_ADMIN_PASSWORD en .env, el admin existente toma la nueva contraseña.
        exists.password_hash = hash_password(settings.seed_admin_password)
        exists.is_active = True
        print("Contraseña del admin actualizada desde SEED_ADMIN_PASSWORD.")


async def seed(reset: bool) -> None:
    async with get_sessionmaker()() as session:
        if reset:
            await _reset(session)
        # Siempre: crea el admin o le aplica la contraseña actual de .env.
        await _ensure_admin(session)
        await _rename_legacy_school(session)
        await session.commit()
        existing = await _demo_event(session)
        if existing is not None:
            print("Los datos demo ya existen. Usa --reset para recrearlos.")
            _print_links(existing, None)
            return

        school = School(name=DEMO_SCHOOL, city="Quito", is_demo=True)
        session.add(school)
        activity = await _create_questions(session)
        live_token = new_token()
        event = Event(
            school=school,
            activity_id=activity.id,
            name="Día de la Amistad",
            description="Evento de demostración de SoftLove.",
            event_date=date.today(),
            status=EventStatus.ACTIVE,
            code=new_event_code(),
            live_token_hash=hash_token(live_token),
            started_at=utcnow(),
            retention_days=get_settings().default_retention_days,
        )
        session.add(event)
        await session.flush()
        await _simulate_participants(session, event)
        await session.commit()
        await refresh_event_results(session, event)
        print("Datos demo creados.")
        _print_links(event, live_token)


async def new_live_link() -> None:
    async with get_sessionmaker()() as session:
        event = await _demo_event(session)
        if event is None:
            print("No hay evento demo. Ejecuta primero: python -m app.seed")
            return
        token = new_token()
        event.live_token_hash = hash_token(token)
        await session.commit()
        print("Enlace de Live regenerado; el anterior deja de funcionar.")
        _print_links(event, token)


async def set_demo_mode(enabled: bool) -> None:
    async with get_sessionmaker()() as session:
        event = await _demo_event(session)
        if event is None:
            print("No hay evento demo. Ejecuta primero: python -m app.seed")
            return
        event.demo_mode = enabled
        await session.commit()
        print("Recarga la pantalla Live para ver el cambio.")
        _print_links(event, None)


async def main() -> None:
    parser = argparse.ArgumentParser(description="Datos de demostración de SoftLove")
    parser.add_argument("--reset", action="store_true", help="Borra y recrea los datos demo")
    parser.add_argument("--live-link", action="store_true", help="Genera un enlace nuevo de Live")
    parser.add_argument(
        "--demo-mode", choices=["on", "off"], help="Activa o desactiva el modo demo"
    )
    args = parser.parse_args()
    try:
        if args.live_link:
            await new_live_link()
        elif args.demo_mode:
            await set_demo_mode(args.demo_mode == "on")
        else:
            await seed(args.reset)
    finally:
        await dispose_engine()


if __name__ == "__main__":
    asyncio.run(main())
