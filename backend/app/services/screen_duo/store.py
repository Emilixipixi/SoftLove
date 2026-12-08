"""Partidas del Dúo en pantalla: viven solo en memoria y se borran solas a los 30 minutos."""

import asyncio
import secrets
import time
import uuid
from dataclasses import dataclass, field

from app.core.errors import AppError
from app.services.screen_duo.generator import BankQuestionGenerator, DuoQuestion, mode_bank
from app.services.screen_duo.modes import DuoMode

TOTAL_QUESTIONS = 5
SESSION_TTL_SECONDS = 30 * 60
MAX_SESSIONS = 500


@dataclass
class ScreenDuo:
    id: str
    event_id: uuid.UUID
    bank: BankQuestionGenerator
    mode: DuoMode = "amistad"
    created: float = field(default_factory=time.monotonic)
    questions: list[DuoQuestion] = field(default_factory=list)
    prepared: list[DuoQuestion] = field(default_factory=list)
    # Respuesta del primero, solo hasta que responde el segundo.
    pending_a: dict[int, str] = field(default_factory=dict)
    scores: dict[int, float] = field(default_factory=dict)
    commons: dict[int, str] = field(default_factory=dict)
    comments: dict[int, str] = field(default_factory=dict)
    turns: int = 0
    lock: asyncio.Lock = field(default_factory=asyncio.Lock)


class ScreenDuoStore:
    """Partidas en memoria de un solo proceso; se borran solas a los 30 minutos."""

    def __init__(self) -> None:
        self._items: dict[str, ScreenDuo] = {}

    def _purge(self) -> None:
        now = time.monotonic()
        for key in [k for k, v in self._items.items() if now - v.created > SESSION_TTL_SECONDS]:
            del self._items[key]

    def create(
        self, event_id: uuid.UUID, bank: BankQuestionGenerator, mode: DuoMode = "amistad"
    ) -> ScreenDuo:
        self._purge()
        if len(self._items) >= MAX_SESSIONS:
            oldest = min(self._items.values(), key=lambda d: d.created)
            del self._items[oldest.id]
        # Todos los modos usan su banco de preguntas abiertas (el del evento es de opciones).
        if mode_bank(mode):
            bank = BankQuestionGenerator(mode_bank(mode))
        duo = ScreenDuo(id=secrets.token_urlsafe(18), event_id=event_id, bank=bank, mode=mode)
        self._items[duo.id] = duo
        return duo

    def get(self, duo_id: str) -> ScreenDuo:
        self._purge()
        duo = self._items.get(duo_id)
        if duo is None:
            raise AppError(
                404, "SCREEN_DUO_NOT_FOUND", "La partida terminó o venció. Empiecen una nueva."
            )
        return duo


store = ScreenDuoStore()
