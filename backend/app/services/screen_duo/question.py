"""Pregunta del Dúo en pantalla y la interfaz de quien las inventa."""

from dataclasses import dataclass
from typing import Literal, Protocol

from app.models.enums import QuestionCategory
from app.services.screen_duo.modes import DuoMode

Source = Literal["ia", "banco"]


@dataclass(frozen=True)
class DuoQuestion:
    prompt: str
    category: QuestionCategory
    source: Source


class QuestionGenerator(Protocol):
    async def generate_set(self, count: int, mode: DuoMode = "amistad") -> list[DuoQuestion]: ...
