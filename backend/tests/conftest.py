"""Fixtures de pruebas. Usan una base de datos separada (TEST_DATABASE_URL)."""

import os

os.environ["ENVIRONMENT"] = "test"
os.environ["DATABASE_URL"] = os.environ.get(
    "TEST_DATABASE_URL", "postgresql+asyncpg://softlove:softlove@localhost:5433/softlove_test"
)
os.environ["STATS_DEBOUNCE_SECONDS"] = "0"
os.environ["PUBLIC_BASE_URL"] = "https://demo.softlove.test"
os.environ["JWT_SECRET"] = "secreto-de-pruebas-con-mas-de-32-caracteres"

from collections.abc import AsyncIterator, Awaitable, Callable
from dataclasses import dataclass
from datetime import date

import pytest
from httpx import ASGITransport, AsyncClient
from sqlalchemy import select
from sqlalchemy.orm import selectinload

from app.core.config import get_settings
from app.core.db import get_engine, get_sessionmaker
from app.core.ratelimit import limiter
from app.core.security import hash_token, new_event_code, new_token
from app.main import app
from app.models import Base, Event, Question, School
from app.models.enums import EventStatus
from app.seed.__main__ import _create_questions

get_settings.cache_clear()
limiter.enabled = False


@pytest.fixture(scope="session", autouse=True)
async def _schema() -> AsyncIterator[None]:
    engine = get_engine()
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.drop_all)
        await conn.run_sync(Base.metadata.create_all)
    yield


@pytest.fixture
async def client() -> AsyncIterator[AsyncClient]:
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as ac:
        yield ac


@dataclass
class EventFixture:
    event: Event
    live_token: str
    questions: list[Question]


EventFactory = Callable[..., Awaitable[EventFixture]]


@pytest.fixture
def make_event() -> EventFactory:
    async def factory(
        status: EventStatus = EventStatus.ACTIVE,
        max_attempts: int = 5,
        cooldown_minutes: int = 15,
        stats_threshold: int = 8,
        demo_mode: bool = False,
        romantic_modes_enabled: bool = False,
    ) -> EventFixture:
        async with get_sessionmaker()() as session:
            school = School(name="Colegio de prueba", is_demo=True)
            session.add(school)
            activity = await _create_questions(session)
            token = new_token()
            event = Event(
                school=school,
                activity_id=activity.id,
                name="Evento de prueba",
                event_date=date.today(),
                status=status,
                code=new_event_code(),
                live_token_hash=hash_token(token),
                max_attempts=max_attempts,
                cooldown_minutes=cooldown_minutes,
                stats_threshold=stats_threshold,
                demo_mode=demo_mode,
                romantic_modes_enabled=romantic_modes_enabled,
            )
            session.add(event)
            await session.commit()
            questions = list(
                await session.scalars(
                    select(Question)
                    .options(selectinload(Question.options))
                    .where(Question.activity_id == activity.id)
                    .order_by(Question.position)
                )
            )
            return EventFixture(event=event, live_token=token, questions=questions)

    return factory


async def join(client: AsyncClient, code: str) -> dict[str, str]:
    resp = await client.post(f"/api/v1/public/events/{code}/participants", json={"consent": True})
    assert resp.status_code == 201, resp.text
    return {"X-Participant-Token": resp.json()["token"]}


async def play(
    client: AsyncClient,
    headers: dict[str, str],
    questions: list[Question],
    choice: int = 0,
) -> dict[str, object]:
    """Juega una conversación completa eligiendo la opción `choice` de cada pregunta."""
    attempt = await client.post("/api/v1/participant/attempts", headers=headers)
    assert attempt.status_code == 201, attempt.text
    attempt_id = attempt.json()["id"]
    for q in questions:
        option = q.options[choice % len(q.options)]
        r = await client.put(
            f"/api/v1/participant/attempts/{attempt_id}/responses/{q.id}",
            headers=headers,
            json={"option_id": str(option.id)},
        )
        assert r.status_code == 204, r.text
    done = await client.post(f"/api/v1/participant/attempts/{attempt_id}/complete", headers=headers)
    assert done.status_code == 200, done.text
    result: dict[str, object] = done.json()
    return result
