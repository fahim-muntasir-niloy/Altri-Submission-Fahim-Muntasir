from datetime import date, datetime

from sqlalchemy import (
    CheckConstraint,
    Date,
    ForeignKey,
    ForeignKeyConstraint,
    Index,
    SmallInteger,
    Text,
    UniqueConstraint,
    text,
)
from sqlalchemy.orm import Mapped, mapped_column

from app.models.base import Base, Timestamp, generated_id, is_monday, not_blank


class Issue(Base):
    __tablename__ = "issue"

    id: Mapped[str] = mapped_column(Text, primary_key=True, server_default=generated_id("i"))
    team_id: Mapped[str] = mapped_column(ForeignKey("team.id"))
    title: Mapped[str] = mapped_column(Text)
    owner_id: Mapped[str] = mapped_column(ForeignKey("app_user.id"))
    priority: Mapped[int | None] = mapped_column(SmallInteger)
    created_at: Mapped[datetime] = mapped_column(Timestamp)
    solved_at: Mapped[datetime | None] = mapped_column(Timestamp)
    resolution_note: Mapped[str | None] = mapped_column(Text)
    source_measurable_id: Mapped[str | None] = mapped_column(Text)
    source_week_start: Mapped[date | None] = mapped_column(Date)
    solved_in_meeting_id: Mapped[str | None] = mapped_column(Text)

    __table_args__ = (
        UniqueConstraint("id", "team_id"),
        ForeignKeyConstraint(
            ["source_measurable_id", "team_id"], ["measurable.id", "measurable.team_id"]
        ),
        ForeignKeyConstraint(
            ["solved_in_meeting_id", "team_id"], ["meeting.id", "meeting.team_id"]
        ),
        not_blank("title"),
        is_monday("source_week_start"),
        CheckConstraint("priority BETWEEN 1 AND 5", name="priority_range"),
        CheckConstraint(
            "(source_measurable_id IS NULL) = (source_week_start IS NULL)",
            name="source_complete",
        ),
        CheckConstraint(
            "(solved_at IS NULL AND resolution_note IS NULL)"
            # IS NOT NULL is needed: length(btrim(NULL)) > 0 is NULL, which a CHECK lets through.
            " OR (solved_at IS NOT NULL AND resolution_note IS NOT NULL"
            " AND length(btrim(resolution_note)) > 0)",
            name="solved_has_note",
        ),
        CheckConstraint(
            "solved_at IS NULL OR solved_at >= created_at", name="solved_after_created"
        ),
        CheckConstraint(
            "solved_in_meeting_id IS NULL OR solved_at IS NOT NULL", name="meeting_only_if_solved"
        ),
        # Make it an Issue: at most one unsolved Issue per (measurable, week).
        Index(
            "uq_issue_one_unsolved_per_source",
            "source_measurable_id",
            "source_week_start",
            unique=True,
            postgresql_where=text("solved_at IS NULL AND source_measurable_id IS NOT NULL"),
        ),
    )
