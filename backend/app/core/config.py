"""Configuración del backend, leída de variables de entorno (.env)."""

from functools import lru_cache
from pathlib import Path
from typing import Literal

from pydantic import Field, ValidationInfo, field_validator, model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

# El .env vive en la raíz del monorepositorio (softlove/.env).
_ROOT_ENV = Path(__file__).resolve().parents[3] / ".env"


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=(_ROOT_ENV, ".env"), env_file_encoding="utf-8", extra="ignore"
    )

    environment: Literal["development", "test", "production"] = "development"
    public_base_url: str = "http://localhost:5173"

    # asyncpg: psycopg en modo asíncrono no funciona con el bucle por defecto de Windows.
    database_url: str = "postgresql+asyncpg://softlove:softlove@localhost:5433/softlove"
    # SSL hacia PostgreSQL. Desactivado en local; activarlo para una base de datos en la nube.
    database_ssl: bool = False

    jwt_secret: str = "cambia-esto-en-tu-env"  # noqa: S105 (valor de ejemplo, se define en .env)
    jwt_expires_minutes: int = 30
    participant_session_hours: int = Field(default=6, ge=1, le=48)
    seed_admin_username: str = "admin"
    seed_admin_password: str = "cambia-esto-en-tu-env"  # noqa: S105

    # Solo activar si el backend está detrás de un proxy o túnel propio (Vite, cloudflared).
    trust_proxy_headers: bool = True

    # IA que interpreta las respuestas habladas. "mock" funciona sin conexión y sin costo.
    ai_provider: Literal["mock", "anthropic", "openai"] = "mock"
    ai_model: str = "claude-haiku-5-5"
    ai_api_key: str = ""
    ai_timeout_seconds: float = Field(default=4.0, gt=0, le=20)
    ai_max_turns_per_attempt: int = Field(default=40, ge=5)
    # Tope de llamadas de pago a la IA por hora (todo el backend). 0 = nunca llamar a la IA.
    ai_max_calls_per_hour: int = Field(default=300, ge=0)

    # Voz a texto en el servidor (solo si el frontend usa VITE_STT_MODE=server).
    stt_provider: Literal["mock", "openai"] = "mock"
    stt_model: str = "whisper-1"
    stt_api_key: str = ""
    stt_timeout_seconds: float = Field(default=8.0, gt=0, le=30)
    stt_max_bytes: int = Field(default=2_000_000, ge=10_000)

    # Voz de SoftBot generada en el servidor: el teléfono reproduce un audio normal, así suena
    # en cualquier iPhone. auto: voces de Windows si el backend corre en Windows; si no, ninguna
    # (el teléfono usa la voz del navegador). openai: voz natural con TTS_API_KEY.
    # azure: voces neuronales de Microsoft (gratis hasta 0,5 millones de caracteres al mes en el
    # plan F0), con acento de Ecuador; usa TTS_API_KEY y TTS_REGION.
    # elevenlabs: las voces más naturales; TTS_API_KEY y en TTS_VOICE el ID de la voz.
    tts_provider: Literal["auto", "none", "windows", "openai", "azure", "elevenlabs"] = "auto"
    # Windows: nombre exacto de la voz (vacío = la primera en español). OpenAI: nombre de la voz.
    # Azure: por ejemplo es-EC-AndreaNeural o es-EC-LuisNeural (vacío = es-EC-AndreaNeural).
    tts_voice: str = ""
    # Azure: región del recurso de Speech (la que aparece junto a la clave, por ejemplo eastus).
    tts_region: str = "eastus"
    # Azure: velocidad y tono. Un poco más rápida y aguda suena más alegre y natural.
    tts_rate: str = Field(default="+6%", pattern=r"^[+-]\d{1,2}%$")
    tts_pitch: str = Field(default="+3%", pattern=r"^[+-]\d{1,2}%$")
    tts_model: str = "gpt-4o-mini-tts"
    tts_api_key: str = ""
    tts_timeout_seconds: float = Field(default=15.0, gt=0, le=60)
    # Audios recientes en memoria (nunca en disco).
    tts_cache_entries: int = Field(default=300, ge=0, le=5000)

    default_retention_days: int = Field(default=30, ge=1, le=365)
    stats_debounce_seconds: float = Field(default=1.0, ge=0)
    attempt_abandon_minutes: int = Field(default=30, ge=5)

    @field_validator("public_base_url")
    @classmethod
    def _sin_barra_final(cls, value: str) -> str:
        return value.rstrip("/")

    @field_validator("database_url")
    @classmethod
    def _driver_asincrono(cls, value: str) -> str:
        """Usa siempre asyncpg en la aplicación, aunque el .env diga psycopg o nada."""
        for prefix in ("postgresql+psycopg://", "postgresql+psycopg2://", "postgresql://"):
            if value.startswith(prefix):
                return "postgresql+asyncpg://" + value[len(prefix) :]
        return value

    @model_validator(mode="after")
    def _secretos_en_produccion(self) -> "Settings":
        """En producción no se arranca con secretos de ejemplo."""
        if self.environment == "production" and (
            len(self.jwt_secret) < 32
            or "cambia" in self.jwt_secret
            or "cambia" in self.seed_admin_password
        ):
            raise ValueError("Define JWT_SECRET (32+ caracteres) y SEED_ADMIN_PASSWORD en .env")
        return self

    @field_validator("ai_model", "stt_model", mode="before")
    @classmethod
    def _modelo_por_defecto(cls, value: object, info: ValidationInfo) -> object:
        """Un AI_MODEL= vacío en el .env usa el modelo por defecto en vez de un texto vacío."""
        if isinstance(value, str) and not value.strip():
            return cls.model_fields[info.field_name or ""].default
        return value


@lru_cache
def get_settings() -> Settings:
    return Settings()
