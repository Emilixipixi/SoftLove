"""Esquemas del panel admin. Solo datos agregados: nunca respuestas individuales ni dúos."""

import uuid
from datetime import date, datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field

from app.models.enums import EventStatus, LiveScreen
from app.schemas.public import QuestionStatsOut


class LoginRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    username: str = Field(min_length=1, max_length=50)
    password: str = Field(min_length=1, max_length=200)


class TokenOut(BaseModel):
    access_token: str
    token_type: Literal["bearer"] = "bearer"  # noqa: S105
    expires_in: int
    username: str


class AdminMeOut(BaseModel):
    username: str


class SchoolIn(BaseModel):
    model_config = ConfigDict(extra="forbid")

    name: str = Field(min_length=2, max_length=120)
    city: str | None = Field(default=None, max_length=80)


class SchoolOut(BaseModel):
    id: uuid.UUID
    name: str
    city: str | None
    is_demo: bool


class EventConfig(BaseModel):
    max_attempts: int = Field(default=5, ge=1, le=20)
    cooldown_minutes: int = Field(default=15, ge=0, le=240)
    # Nunca menor a 5: protege la privacidad en grupos pequeños.
    stats_threshold: int = Field(default=8, ge=5, le=100)
    duo_enabled: bool = True
    # Crush y Pareja en el Dúo en pantalla: apagados por defecto.
    romantic_modes_enabled: bool = False
    max_duos_per_device: int = Field(default=3, ge=0, le=20)
    voice_ai_enabled: bool = True
    retention_days: int = Field(default=30, ge=1, le=365)


class EventCreate(EventConfig):
    model_config = ConfigDict(extra="forbid")

    school_id: uuid.UUID
    name: str = Field(min_length=2, max_length=120)
    description: str = Field(default="", max_length=500)
    event_date: date


class EventUpdate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    name: str | None = Field(default=None, min_length=2, max_length=120)
    description: str | None = Field(default=None, max_length=500)
    event_date: date | None = None
    max_attempts: int | None = Field(default=None, ge=1, le=20)
    cooldown_minutes: int | None = Field(default=None, ge=0, le=240)
    stats_threshold: int | None = Field(default=None, ge=5, le=100)
    duo_enabled: bool | None = None
    romantic_modes_enabled: bool | None = None
    max_duos_per_device: int | None = Field(default=None, ge=0, le=20)
    voice_ai_enabled: bool | None = None
    retention_days: int | None = Field(default=None, ge=1, le=365)


class EventSummaryOut(BaseModel):
    id: uuid.UUID
    name: str
    school: str
    event_date: date
    status: EventStatus
    code: str
    demo_mode: bool
    participants: int


class AdminQuestionOut(BaseModel):
    id: uuid.UUID
    position: int
    label: str


class EventDetailOut(EventConfig):
    id: uuid.UUID
    school_id: uuid.UUID
    school: str
    name: str
    description: str
    event_date: date
    status: EventStatus
    code: str
    join_url: str
    demo_mode: bool
    live_screen: LiveScreen
    active_question_id: uuid.UUID | None
    started_at: datetime | None
    finished_at: datetime | None
    questions: list[AdminQuestionOut]


class EventCreatedOut(EventDetailOut):
    # El enlace de Live solo se muestra una vez: en la base de datos se guarda su hash.
    live_url: str


class StatusRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    status: Literal["active", "paused", "finished"]


class LiveControlRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    screen: LiveScreen | None = None
    # Presente y null: quita la pregunta activa. Ausente: no la cambia.
    active_question_id: uuid.UUID | None = None
    clear_active_question: bool = False


class DemoRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    enabled: bool


class LiveLinkOut(BaseModel):
    live_url: str


class CodeOut(BaseModel):
    code: str
    join_url: str


class DeleteDataRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    # Hay que escribir el código del evento para confirmar.
    confirm_code: str = Field(min_length=4, max_length=12)


class DeleteDataOut(BaseModel):
    participants_deleted: int


class AdminStatsOut(BaseModel):
    demo_mode: bool
    threshold: int
    # Dispositivos únicos y conversaciones de los datos que se muestran (reales o demo).
    participants: int
    completed_attempts: int
    real_participants: int
    duos_completed: int
    questions: list[QuestionStatsOut]
