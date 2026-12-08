"""Esquemas del Dúo en pantalla."""

from typing import Literal

from pydantic import BaseModel, ConfigDict, Field

from app.services.screen_duo.modes import DuoMode

Player = Literal["A", "B"]


class DuoScreenStartRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    event_code: str = Field(min_length=4, max_length=20)
    mode: DuoMode = "amistad"


class DuoScreenStartOut(BaseModel):
    session_id: str
    total_questions: int
    event_name: str
    ai_enabled: bool
    mode: DuoMode


class DuoScreenModesOut(BaseModel):
    event_name: str
    # Amistad siempre; Crush y Pareja solo si el evento los activa.
    modes: list[DuoMode]


class DuoScreenQuestionOut(BaseModel):
    index: int
    prompt: str
    topic: str
    source: Literal["ia", "banco"]


class DuoScreenAnswerRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    player: Player
    # Texto hablado (o escrito si la voz falla). Se usa en memoria y se descarta.
    transcript: str = Field(max_length=1000)
    retry: bool = False


class DuoScreenAnswerOut(BaseModel):
    action: Literal["confirm", "reprompt", "fallback"]
    softbot_reply: str
    safety_flag: Literal["none", "personal_data", "inappropriate", "risk"]
    both_answered: bool
    similarity: int | None


class DuoScreenCommonOut(BaseModel):
    topic: str
    label: str


class DuoScreenDetailOut(BaseModel):
    index: int
    prompt: str
    topic: str
    # Compatibilidad de esa pregunta (0 a 100), estimada por SoftBot.
    similarity: int
    common: str | None
    comment: str


class DuoScreenResultOut(BaseModel):
    mode: DuoMode
    affinity: int
    details: list[DuoScreenDetailOut]
    common: list[DuoScreenCommonOut]
    differences: list[str]
    suggestion: str
    softbot_message: str


class AIStatusOut(BaseModel):
    provider: str
    model: str | None
    ok: bool
    detail: str
