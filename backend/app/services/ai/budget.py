"""Ahorro de costos de la IA.

1. Respuesta obvia, sin IA: si el estudiante dice claramente una opción ("rock", "la segunda"),
   el modo mock ya la entiende y no se llama a la IA de pago.
2. Tope de llamadas por hora (AI_MAX_CALLS_PER_HOUR): al llegar, SoftBot sigue funcionando con
   el modo mock y las preguntas del banco hasta la hora siguiente: la factura tiene techo.
"""

import logging
import re
import time

from app.core.config import get_settings
from app.services.ai.mock import MockAIProvider
from app.services.ai.text import normalize
from app.services.ai.types import AIProvider, AIProviderError, Interpretation, QuestionContext

log = logging.getLogger(__name__)

# Con estas palabras la respuesta puede ser una negación ("no me gusta el rock"): mejor la IA.
_NEEDS_AI = re.compile(r"\b(no|nada|ninguna?|nunca|pero|aunque|odio|tampoco)\b")
QUICK_CONFIDENCE = 0.75


class AIBudget:
    """Cuenta las llamadas de pago en la hora actual (en memoria, un proceso)."""

    def __init__(self) -> None:
        self._window = time.monotonic()
        self._count = 0

    def try_spend(self) -> bool:
        now = time.monotonic()
        if now - self._window >= 3600:
            self._window, self._count = now, 0
        limit = get_settings().ai_max_calls_per_hour
        if self._count >= limit:
            if self._count == limit:
                log.warning("Tope de IA por hora alcanzado (%s): se usa el modo mock", limit)
                self._count += 1
            return False
        self._count += 1
        return True

    def reset(self) -> None:
        self._window, self._count = time.monotonic(), 0


budget = AIBudget()


class CostSavingProvider:
    """Envuelve al proveedor de pago: primero intenta gratis y respeta el tope por hora."""

    def __init__(self, real: AIProvider) -> None:
        self._real = real
        self._mock = MockAIProvider()
        self.name = real.name

    async def interpret(self, question: QuestionContext, transcript: str) -> Interpretation:
        if not _NEEDS_AI.search(normalize(transcript)):
            quick = await self._mock.interpret(question, transcript)
            if quick.option_id is not None and quick.confidence >= QUICK_CONFIDENCE:
                return quick
        if not budget.try_spend():
            raise AIProviderError("Tope de IA por hora alcanzado")
        return await self._real.interpret(question, transcript)
