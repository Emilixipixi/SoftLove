"""Esquemas de la API pública y del participante."""

import uuid
from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field

from app.models.enums import EventStatus, QuestionCategory


class ErrorDetail(BaseModel):
    code: str
    message: str
    details: dict[str, object] = Field(default_factory=dict)


class ErrorResponse(BaseModel):
    error: ErrorDetail


class PublicEvent(BaseModel):
    name: str
    school: str
    description: str
    status: EventStatus
    duo_enabled: bool
    voice_ai_enabled: bool
    demo_mode: bool
    max_attempts: int
    cooldown_minutes: int
    retention_days: int


class JoinRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    # El participante solo se crea si acepta. Sin aceptación no se guarda nada.
    consent: Literal[True]


class JoinResponse(BaseModel):
    token: str
    expires_at: datetime


class ParticipantStatusOut(BaseModel):
    event_status: EventStatus
    max_attempts: int
    attempts_left: int
    cooldown_until: datetime | None
    retry_after_seconds: int
    has_result: bool
    in_progress_attempt_id: uuid.UUID | None


class OptionOut(BaseModel):
    id: uuid.UUID
    label: str
    icon: str


class QuestionOut(BaseModel):
    id: uuid.UUID
    position: int
    category: QuestionCategory
    softbot_prompt: str
    options: list[OptionOut]


class ActivityOut(BaseModel):
    # false: la universidad desactivó la voz con IA y solo se responde tocando las opciones.
    voice_ai_enabled: bool
    questions: list[QuestionOut]


class TurnRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    question_id: uuid.UUID
    # Texto transcrito por el navegador. Se usa en memoria y se descarta: nunca se guarda.
    transcript: str = Field(max_length=1000)
    # true si es la segunda oportunidad (después de una repregunta).
    retry: bool = False


class TurnOut(BaseModel):
    action: Literal["confirm", "reprompt", "fallback"]
    option_id: uuid.UUID | None
    option_label: str | None
    softbot_reply: str
    safety_flag: Literal["none", "personal_data", "inappropriate", "risk"]


class AttemptOut(BaseModel):
    id: uuid.UUID
    started_at: datetime


class AnswerRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    option_id: uuid.UUID


class TraitOut(BaseModel):
    key: str
    label: str
    percent: int


class ProfileOut(BaseModel):
    key: str
    title: str
    traits: list[TraitOut]


class OptionShareOut(BaseModel):
    option_id: uuid.UUID
    label: str
    icon: str
    percent: int


class QuestionStatsOut(BaseModel):
    question_id: uuid.UUID
    position: int
    label: str
    ready: bool
    needed: int
    total: int | None
    options: list[OptionShareOut]


class GroupStatsOut(BaseModel):
    demo_mode: bool
    threshold: int
    participants: int
    questions: list[QuestionStatsOut]


class DuoJoinRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    code: str = Field(min_length=4, max_length=12)


class DuoCommonOut(BaseModel):
    category_label: str
    label: str
    icon: str


class DuoResultOut(BaseModel):
    affinity: int = Field(ge=0, le=100)
    # Solo lo que ambos eligieron igual; nunca las respuestas individuales del otro.
    common: list[DuoCommonOut]
    differences: list[str]
    suggestion: str
    softbot_message: str


class DuoOut(BaseModel):
    id: uuid.UUID
    status: Literal["waiting", "pending_confirmation", "completed", "cancelled", "expired"]
    role: Literal["host", "guest"]
    # Solo para quien generó el código, mientras espera.
    code: str | None
    expires_at: datetime
    partner_joined: bool
    me_confirmed: bool
    partner_confirmed: bool
    result: DuoResultOut | None
