"""Tables. Integrity rules live here as DB constraints, not only in the API."""

from datetime import date, datetime
from decimal import Decimal

from sqlalchemy import (
    Boolean,
    CheckConstraint,
    Date,
    DateTime,
    ForeignKey,
    ForeignKeyConstraint,
    Index,
    Numeric,
    SmallInteger,
    Text,
    UniqueConstraint,
    text,
)
from sqlalchemy.orm import Mapped, mapped_column
from sqlalchemy.sql.elements import TextClause

from app.db import Base

Timestamp = DateTime(timezone=True)


def _generated_id(prefix: str) -> TextClause:
    # Seed ids look like "i7"; generated ones carry a uuid so they never collide.
    return text(f"'{prefix}_' || replace(gen_random_uuid()::text, '-', '')")


def _not_blank(column: str) -> CheckConstraint:
    return CheckConstraint(f"length(btrim({column})) > 0", name=f"{column}_not_blank")


def _is_monday(column: str) -> CheckConstraint:
    return CheckConstraint(f"extract(isodow from {column}) = 1", name=f"{column}_is_monday")


class Company(Base):
    __tablename__ = "company"

    id: Mapped[str] = mapped_column(Text, primary_key=True)
    name: Mapped[str] = mapped_column(Text)
    timezone: Mapped[str] = mapped_column(Text)


class Team(Base):
    __tablename__ = "team"

    id: Mapped[str] = mapped_column(Text, primary_key=True)
    company_id: Mapped[str] = mapped_column(ForeignKey("company.id"))
    name: Mapped[str] = mapped_column(Text)

    __table_args__ = (UniqueConstraint("company_id", "name"), _not_blank("name"))


class User(Base):
    # "user" is a reserved word in Postgres.
    __tablename__ = "app_user"

    id: Mapped[str] = mapped_column(Text, primary_key=True)
    company_id: Mapped[str] = mapped_column(ForeignKey("company.id"))
    name: Mapped[str] = mapped_column(Text)
    email: Mapped[str] = mapped_column(Text, unique=True)
    role: Mapped[str] = mapped_column(Text)

    __table_args__ = (
        CheckConstraint("role IN ('admin', 'team_member', 'observer')", name="role_valid"),
    )


class Membership(Base):
    __tablename__ = "membership"

    user_id: Mapped[str] = mapped_column(ForeignKey("app_user.id"), primary_key=True)
    team_id: Mapped[str] = mapped_column(ForeignKey("team.id"), primary_key=True)


class Measurable(Base):
    __tablename__ = "measurable"

    id: Mapped[str] = mapped_column(Text, primary_key=True)
    team_id: Mapped[str] = mapped_column(ForeignKey("team.id"))
    name: Mapped[str] = mapped_column(Text)
    owner_id: Mapped[str] = mapped_column(ForeignKey("app_user.id"))
    unit: Mapped[str] = mapped_column(Text)
    goal_type: Mapped[str] = mapped_column(Text)
    goal_value: Mapped[Decimal | None] = mapped_column(Numeric)
    goal_min: Mapped[Decimal | None] = mapped_column(Numeric)
    goal_max: Mapped[Decimal | None] = mapped_column(Numeric)

    __table_args__ = (
        # Lets Issues reference (measurable, team) so a source can't cross teams.
        UniqueConstraint("id", "team_id"),
        _not_blank("name"),
        CheckConstraint(
            "(goal_type IN ('at_least', 'at_most', 'exactly')"
            " AND goal_value IS NOT NULL AND goal_min IS NULL AND goal_max IS NULL)"
            " OR (goal_type = 'between'"
            " AND goal_value IS NULL AND goal_min IS NOT NULL AND goal_max IS NOT NULL"
            " AND goal_min <= goal_max)",
            name="goal_shape",
        ),
    )


class Score(Base):
    __tablename__ = "score"

    measurable_id: Mapped[str] = mapped_column(
        ForeignKey("measurable.id", ondelete="CASCADE"), primary_key=True
    )
    week_start: Mapped[date] = mapped_column(Date, primary_key=True)
    value: Mapped[Decimal] = mapped_column(Numeric)

    __table_args__ = (_is_monday("week_start"),)


class Rock(Base):
    __tablename__ = "rock"

    id: Mapped[str] = mapped_column(Text, primary_key=True)
    team_id: Mapped[str] = mapped_column(ForeignKey("team.id"))
    title: Mapped[str] = mapped_column(Text)
    owner_id: Mapped[str] = mapped_column(ForeignKey("app_user.id"))
    quarter: Mapped[str] = mapped_column(Text)
    status: Mapped[str] = mapped_column(Text)

    __table_args__ = (
        _not_blank("title"),
        CheckConstraint("quarter ~ '^[0-9]{4}-Q[1-4]$'", name="quarter_format"),
        CheckConstraint("status IN ('on_track', 'off_track', 'complete')", name="status_valid"),
    )


class Milestone(Base):
    __tablename__ = "milestone"

    id: Mapped[str] = mapped_column(Text, primary_key=True)
    rock_id: Mapped[str] = mapped_column(ForeignKey("rock.id", ondelete="CASCADE"))
    title: Mapped[str] = mapped_column(Text)
    due_date: Mapped[date] = mapped_column(Date)
    done: Mapped[bool] = mapped_column(Boolean, server_default=text("false"))

    __table_args__ = (_not_blank("title"),)


class Meeting(Base):
    __tablename__ = "meeting"

    id: Mapped[str] = mapped_column(Text, primary_key=True, server_default=_generated_id("mt"))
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


class Issue(Base):
    __tablename__ = "issue"

    id: Mapped[str] = mapped_column(Text, primary_key=True, server_default=_generated_id("i"))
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
        _not_blank("title"),
        _is_monday("source_week_start"),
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


class Todo(Base):
    __tablename__ = "todo"

    id: Mapped[str] = mapped_column(Text, primary_key=True, server_default=_generated_id("t"))
    team_id: Mapped[str] = mapped_column(ForeignKey("team.id"))
    title: Mapped[str] = mapped_column(Text)
    owner_id: Mapped[str] = mapped_column(ForeignKey("app_user.id"))
    due_date: Mapped[date] = mapped_column(Date)
    done_at: Mapped[datetime | None] = mapped_column(Timestamp)
    source_issue_id: Mapped[str | None] = mapped_column(Text)
    created_at: Mapped[datetime] = mapped_column(Timestamp)
    created_in_meeting_id: Mapped[str | None] = mapped_column(Text)

    __table_args__ = (
        ForeignKeyConstraint(["source_issue_id", "team_id"], ["issue.id", "issue.team_id"]),
        ForeignKeyConstraint(
            ["created_in_meeting_id", "team_id"], ["meeting.id", "meeting.team_id"]
        ),
        _not_blank("title"),
    )
