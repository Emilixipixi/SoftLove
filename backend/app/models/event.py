"""Eventos y su configuración."""

import uuid
from datetime import date, datetime

from sqlalchemy import (
    Boolean,
    CheckConstraint,
    Date,
    DateTime,
    Enum,
    ForeignKey,
    SmallInteger,
    String,
    Text,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.models.activity import Activity
from app.models.base import Base, CreatedAt, UUIDPk
from app.models.enums import EventStatus, LiveScreen
from app.models.school import School


def _values(enum_cls: type[EventStatus] | type[LiveScreen]) -> list[str]:
    return [m.value for m in enum_cls]


class Event(UUIDPk, CreatedAt, Base):
    __tablename__ = "events"
    __table_args__ = (
        CheckConstraint("stats_threshold >= 5", name="stats_threshold_min"),
        CheckConstraint("max_attempts >= 1", name="max_attempts_min"),
        CheckConstraint("cooldown_minutes >= 0", name="cooldown_min"),
        CheckConstraint("max_duos_per_device >= 0", name="max_duos_min"),
    )

    school_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("schools.id", ondelete="CASCADE"))
    activity_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("activities.id"))
    name: Mapped[str] = mapped_column(String(120))
    description: Mapped[str] = mapped_column(Text, default="")
    event_date: Mapped[date] = mapped_column(Date)
    status: Mapped[EventStatus] = mapped_column(
        Enum(EventStatus, name="event_status", values_callable=_values),
        default=EventStatus.DRAFT,
    )
    code: Mapped[str] = mapped_column(String(12), unique=True)
    live_token_hash: Mapped[str] = mapped_column(String(64))

    max_attempts: Mapped[int] = mapped_column(SmallInteger, default=5)
    cooldown_minutes: Mapped[int] = mapped_column(SmallInteger, default=15)
    stats_threshold: Mapped[int] = mapped_column(SmallInteger, default=8)
    duo_enabled: Mapped[bool] = mapped_column(Boolean, default=True)
    # Modos Crush y Pareja del Dúo en pantalla (universitarios). Apagados por defecto.
    romantic_modes_enabled: Mapped[bool] = mapped_column(Boolean, default=False)
    max_duos_per_device: Mapped[int] = mapped_column(SmallInteger, default=3)
    voice_ai_enabled: Mapped[bool] = mapped_column(Boolean, default=True)
    demo_mode: Mapped[bool] = mapped_column(Boolean, default=False)

    active_question_id: Mapped[uuid.UUID | None] = mapped_column(
        ForeignKey("questions.id", ondelete="SET NULL")
    )
    live_screen: Mapped[LiveScreen] = mapped_column(
        Enum(LiveScreen, name="live_screen", values_callable=_values),
        default=LiveScreen.WELCOME,
    )
    retention_days: Mapped[int] = mapped_column(SmallInteger, default=30)
    started_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    finished_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))

    school: Mapped[School] = relationship()
    activity: Mapped[Activity] = relationship()
