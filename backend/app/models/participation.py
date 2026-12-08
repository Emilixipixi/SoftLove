"""Participantes anónimos, intentos y respuestas.

Privacidad: aquí no hay nombre, correo, teléfono, curso, IP, user-agent,
audio ni transcripción. Solo un hash del token y las opciones elegidas.
"""

import uuid
from datetime import datetime

from sqlalchemy import Boolean, DateTime, Enum, ForeignKey, Index, SmallInteger, String, text
from sqlalchemy import UniqueConstraint as UQ
from sqlalchemy.orm import Mapped, mapped_column

from app.models.base import Base, CreatedAt, UUIDPk, utcnow
from app.models.enums import AttemptStatus


class Participant(UUIDPk, CreatedAt, Base):
    __tablename__ = "participants"

    event_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("events.id", ondelete="CASCADE"), index=True
    )
    token_hash: Mapped[str] = mapped_column(String(64), unique=True)
    consent_accepted_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)
    attempts_in_cycle: Mapped[int] = mapped_column(SmallInteger, default=0)
    cooldown_until: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    expires_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    is_demo: Mapped[bool] = mapped_column(Boolean, default=False)


class ParticipationAttempt(UUIDPk, Base):
    __tablename__ = "participation_attempts"
    __table_args__ = (
        # Solo una "última conversación completada" por dispositivo.
        Index(
            "uq_attempts_latest_per_participant",
            "participant_id",
            unique=True,
            postgresql_where=text("is_latest_completed"),
        ),
        Index("ix_attempts_event_status", "event_id", "status"),
    )

    participant_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("participants.id", ondelete="CASCADE"), index=True
    )
    event_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("events.id", ondelete="CASCADE"))
    status: Mapped[AttemptStatus] = mapped_column(
        Enum(
            AttemptStatus,
            name="attempt_status",
            values_callable=lambda e: [m.value for m in e],
        ),
        default=AttemptStatus.IN_PROGRESS,
    )
    is_latest_completed: Mapped[bool] = mapped_column(Boolean, default=False)
    profile_key: Mapped[str | None] = mapped_column(String(40))
    started_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)
    completed_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    is_demo: Mapped[bool] = mapped_column(Boolean, default=False)


class Response(UUIDPk, Base):
    __tablename__ = "responses"
    __table_args__ = (
        UQ("attempt_id", "question_id", name="uq_responses_attempt_question"),
        Index("ix_responses_question_option", "question_id", "option_id"),
    )

    attempt_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("participation_attempts.id", ondelete="CASCADE")
    )
    question_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("questions.id", ondelete="CASCADE"))
    option_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("options.id", ondelete="CASCADE"))
    is_demo: Mapped[bool] = mapped_column(Boolean, default=False)
