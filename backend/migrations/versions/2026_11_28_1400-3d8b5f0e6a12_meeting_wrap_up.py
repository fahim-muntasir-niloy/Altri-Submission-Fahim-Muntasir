"""Wrap-up step on meetings: attendees are asked to rate before the meeting closes.

Revision ID: 3d8b5f0e6a12
Revises: 7c1e4d9a2b60
Create Date: 2026-11-28 14:00:00.000000

"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "3d8b5f0e6a12"
down_revision: str | Sequence[str] | None = "7c1e4d9a2b60"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.add_column("meeting", sa.Column("wrapping_up_at", sa.DateTime(timezone=True)))
    op.create_check_constraint(
        op.f("ck_meeting_wraps_up_after_start"),
        "meeting",
        "wrapping_up_at IS NULL OR wrapping_up_at >= started_at",
    )


def downgrade() -> None:
    op.drop_constraint(op.f("ck_meeting_wraps_up_after_start"), "meeting", type_="check")
    op.drop_column("meeting", "wrapping_up_at")
