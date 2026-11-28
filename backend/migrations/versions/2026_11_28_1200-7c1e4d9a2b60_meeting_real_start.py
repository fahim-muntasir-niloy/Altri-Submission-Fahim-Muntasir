"""Real start time on meetings, so the section timer moves while APP_NOW stays fixed.

Revision ID: 7c1e4d9a2b60
Revises: 250d86501313
Create Date: 2026-11-28 12:00:00.000000

"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "7c1e4d9a2b60"
down_revision: str | Sequence[str] | None = "250d86501313"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None

_OLD = "ended_at IS NOT NULL OR (section IS NOT NULL AND section_started_at IS NOT NULL)"
_NEW = (
    "ended_at IS NOT NULL OR (section IS NOT NULL AND section_started_at IS NOT NULL"
    " AND real_started_at IS NOT NULL)"
)


def upgrade() -> None:
    op.add_column("meeting", sa.Column("real_started_at", sa.DateTime(timezone=True)))
    # A meeting already running had every timestamp at APP_NOW; its clock starts now.
    op.execute("UPDATE meeting SET real_started_at = now() WHERE ended_at IS NULL")
    op.drop_constraint(op.f("ck_meeting_active_has_section"), "meeting", type_="check")
    op.create_check_constraint(op.f("ck_meeting_active_has_section"), "meeting", _NEW)


def downgrade() -> None:
    op.drop_constraint(op.f("ck_meeting_active_has_section"), "meeting", type_="check")
    op.create_check_constraint(op.f("ck_meeting_active_has_section"), "meeting", _OLD)
    op.drop_column("meeting", "real_started_at")
