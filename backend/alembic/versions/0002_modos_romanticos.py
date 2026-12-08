"""modos crush y pareja por evento

Revision ID: 0002
Revises: 0001
Create Date: 2026-12-02 16:00:00
"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "0002"
down_revision: str | None = "0001"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    # Apagado por defecto: el organizador decide si el evento usa Crush y Pareja.
    op.add_column(
        "events",
        sa.Column(
            "romantic_modes_enabled", sa.Boolean(), nullable=False, server_default=sa.false()
        ),
    )


def downgrade() -> None:
    op.drop_column("events", "romantic_modes_enabled")
