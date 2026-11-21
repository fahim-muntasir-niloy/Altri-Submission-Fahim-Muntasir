from datetime import date, datetime

from sqlalchemy import Date, ForeignKey, ForeignKeyConstraint, Text
from sqlalchemy.orm import Mapped, mapped_column

from app.models.base import Base, Timestamp, generated_id, not_blank


class Todo(Base):
    __tablename__ = "todo"

    id: Mapped[str] = mapped_column(Text, primary_key=True, server_default=generated_id("t"))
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
        not_blank("title"),
    )
