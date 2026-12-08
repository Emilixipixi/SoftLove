"""Cuestionario: actividades, preguntas y opciones canónicas."""

import uuid
from decimal import Decimal

from sqlalchemy import ARRAY, Boolean, Enum, ForeignKey, Numeric, SmallInteger, String, Text
from sqlalchemy import UniqueConstraint as UQ
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.models.base import Base, CreatedAt, UUIDPk
from app.models.enums import QuestionCategory


class Activity(UUIDPk, CreatedAt, Base):
    __tablename__ = "activities"

    name: Mapped[str] = mapped_column(String(120))
    is_demo: Mapped[bool] = mapped_column(Boolean, default=False)

    questions: Mapped[list["Question"]] = relationship(
        back_populates="activity", order_by="Question.position", cascade="all, delete-orphan"
    )


class Question(UUIDPk, Base):
    __tablename__ = "questions"
    __table_args__ = (UQ("activity_id", "position", name="uq_questions_activity_position"),)

    activity_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("activities.id", ondelete="CASCADE"), index=True
    )
    position: Mapped[int] = mapped_column(SmallInteger)
    category: Mapped[QuestionCategory] = mapped_column(
        Enum(
            QuestionCategory,
            name="question_category",
            values_callable=lambda e: [m.value for m in e],
        )
    )
    softbot_prompt: Mapped[str] = mapped_column(Text)
    live_label: Mapped[str] = mapped_column(String(80))
    weight: Mapped[Decimal] = mapped_column(Numeric(3, 2), default=Decimal("1.00"))

    activity: Mapped[Activity] = relationship(back_populates="questions")
    options: Mapped[list["Option"]] = relationship(
        back_populates="question", order_by="Option.position", cascade="all, delete-orphan"
    )


class Option(UUIDPk, Base):
    __tablename__ = "options"
    __table_args__ = (UQ("question_id", "position", name="uq_options_question_position"),)

    question_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("questions.id", ondelete="CASCADE"), index=True
    )
    position: Mapped[int] = mapped_column(SmallInteger)
    label: Mapped[str] = mapped_column(String(60))
    icon: Mapped[str] = mapped_column(String(40))
    keywords: Mapped[list[str]] = mapped_column(ARRAY(String(40)), default=list)
    affinity_tags: Mapped[list[str]] = mapped_column(ARRAY(String(30)), default=list)
    trait_tags: Mapped[list[str]] = mapped_column(ARRAY(String(30)), default=list)

    question: Mapped[Question] = relationship(back_populates="options")
