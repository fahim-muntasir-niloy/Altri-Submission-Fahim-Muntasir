from datetime import datetime

from sqlalchemy import (
    CheckConstraint,
    ForeignKey,
    ForeignKeyConstraint,
    Index,
    SmallInteger,
    Text,
    UniqueConstraint,
    text,
)
from sqlalchemy.orm import Mapped, mapped_column

from app.models.base import Base, Timestamp, generated_id


class Meeting(Base):
    __tablename__ = "meeting"

    id: Mapped[str] = mapped_column(Text, primary_key=True, server_default=generated_id("mt"))
    team_id: Mapped[str] = mapped_column(ForeignKey("team.id"))
    facilitator_id: Mapped[str] = mapped_column(ForeignKey("app_user.id"))
    started_at: Mapped[datetime] = mapped_column(Timestamp)
    ended_at: Mapped[datetime | None] = mapped_column(Timestamp)
    # Server-owned agenda state; clients compute elapsed time from section_started_at.
    section: Mapped[str | None] = mapped_column(Text)
    section_started_at: Mapped[datetime | None] = mapped_column(Timestamp)

    __table_args__ = (
        UniqueConstraint("id", "team_id"),
        CheckConstraint("section IN ('scorecard', 'ids', 'conclude')", name="section_valid"),
        CheckConstraint(
            "ended_at IS NOT NULL OR (section IS NOT NULL AND section_started_at IS NOT NULL)",
            name="active_has_section",
        ),
        CheckConstraint("ended_at IS NULL OR ended_at >= started_at", name="ends_after_start"),
        Index(
            "uq_meeting_one_active_per_team",
            "team_id",
            unique=True,
            postgresql_where=text("ended_at IS NULL"),
        ),
    )


class MeetingAttendee(Base):
    __tablename__ = "meeting_attendee"

    meeting_id: Mapped[str] = mapped_column(
        ForeignKey("meeting.id", ondelete="CASCADE"), primary_key=True
    )
    user_id: Mapped[str] = mapped_column(ForeignKey("app_user.id"), primary_key=True)


class MeetingRating(Base):
    __tablename__ = "meeting_rating"

    meeting_id: Mapped[str] = mapped_column(Text, primary_key=True)
    user_id: Mapped[str] = mapped_column(Text, primary_key=True)
    rating: Mapped[int] = mapped_column(SmallInteger)

    __table_args__ = (
        # Only attendees can rate.
        ForeignKeyConstraint(
            ["meeting_id", "user_id"],
            ["meeting_attendee.meeting_id", "meeting_attendee.user_id"],
            ondelete="CASCADE",
        ),
        CheckConstraint("rating BETWEEN 1 AND 10", name="rating_range"),
    )
