from datetime import date
from decimal import Decimal

from sqlalchemy import CheckConstraint, Date, ForeignKey, Numeric, Text, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column

from app.models.base import Base, is_monday, not_blank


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
        not_blank("name"),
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

    __table_args__ = (is_monday("week_start"),)
