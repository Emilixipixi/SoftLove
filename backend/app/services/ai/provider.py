"""Elige el proveedor de IA según la configuración."""

import logging
from functools import lru_cache

from app.core.config import get_settings
from app.services.ai.anthropic import AnthropicProvider
from app.services.ai.budget import CostSavingProvider
from app.services.ai.mock import MockAIProvider
from app.services.ai.openai import OpenAIProvider
from app.services.ai.types import AIProvider

log = logging.getLogger(__name__)


@lru_cache
def get_ai_provider() -> AIProvider:
    settings = get_settings()
    if settings.ai_provider == "mock":
        return MockAIProvider()
    if not settings.ai_api_key:
        log.warning("AI_PROVIDER=%s sin AI_API_KEY: se usa el modo mock", settings.ai_provider)
        return MockAIProvider()
    real: AIProvider
    if settings.ai_provider == "openai":
        real = OpenAIProvider(
            api_key=settings.ai_api_key,
            model=settings.ai_model,
            timeout=settings.ai_timeout_seconds,
        )
    else:
        real = AnthropicProvider(
            api_key=settings.ai_api_key,
            model=settings.ai_model,
            timeout=settings.ai_timeout_seconds,
        )
    # Respuestas obvias sin pagar y tope de llamadas por hora.
    return CostSavingProvider(real)
