"""Tipos compartidos por los proveedores de IA."""

import uuid
from dataclasses import dataclass
from typing import Literal, Protocol

from pydantic import BaseModel, Field

SafetyFlag = Literal["none", "personal_data", "inappropriate", "risk"]


@dataclass(frozen=True)
class OptionContext:
    id: uuid.UUID
    label: str
    keywords: tuple[str, ...]


@dataclass(frozen=True)
class QuestionContext:
    prompt: str
    options: tuple[OptionContext, ...]


class Interpretation(BaseModel):
    """Salida estructurada de la IA, validada con Pydantic."""

    option_id: uuid.UUID | None = None
    confidence: float = Field(ge=0, le=1)
    softbot_reply: str = Field(default="", max_length=200)
    safety_flag: SafetyFlag = "none"


class AIProvider(Protocol):
    name: str

    async def interpret(self, question: QuestionContext, transcript: str) -> Interpretation: ...


class AIProviderError(Exception):
    """Fallo del proveedor real (red, tiempo, formato). Nunca incluye la transcripción."""
