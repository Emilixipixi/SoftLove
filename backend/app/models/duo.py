"""Sesiones del Modo Dúo (la lógica se implementa en la Fase 6)."""

import uuid
from datetime import datetime
from typing import Any

from sqlalchemy import DateTime, Enum, ForeignKey, Index, String, text
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, mapped_column

from app.models.base import Base, CreatedAt, UUIDPk
from app.models.enums import DuoStatus


class DuoSession(UUIDPk, CreatedAt, Base):
    __tablename__ = "duo_sessions"
    __table_args__ = (
        Index(
            "uq_duo_active_code",
            "code",
            unique=True,
            postgresql_where=text("status IN ('waiting', 'pending_confirmation')"),
        ),
    )

    event_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("events.id", ondelete="CASCADE"), index=True
    )
    code: Mapped[str] = mapped_column(String(6))
    host_participant_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("participants.id", ondelete="CASCADE"), index=True
    )
    host_attempt_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("participation_attempts.id", ondelete="CASCADE")
    )
    guest_participant_id: Mapped[uuid.UUID | None] = mapped_column(
        ForeignKey("participants.id", ondelete="CASCADE"), index=True
    )
    guest_attempt_id: Mapped[uuid.UUID | None] = mapped_column(
        ForeignKey("participation_attempts.id", ondelete="CASCADE")
    )
    status: Mapped[DuoStatus] = mapped_column(
        Enum(DuoStatus, name="duo_status", values_callable=lambda e: [m.value for m in e]),
        default=DuoStatus.WAITING,
    )
    host_confirmed_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    guest_confirmed_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    expires_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    result: Mapped[dict[str, Any] | None] = mapped_column(JSONB)
