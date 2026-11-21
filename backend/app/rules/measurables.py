from dataclasses import dataclass
from datetime import date
from decimal import Decimal
from typing import Literal

GoalType = Literal["at_least", "at_most", "exactly", "between"]
MeasurableStatus = Literal["on_track", "off_track", "pending"]


@dataclass(frozen=True)
class Goal:
    type: GoalType
    value: Decimal | None = None
    min: Decimal | None = None
    max: Decimal | None = None


def meets_goal(goal: Goal, score: Decimal) -> bool:
    """Boundaries are on track."""
    match goal.type:
        case "at_least" if goal.value is not None:
            return score >= goal.value
        case "at_most" if goal.value is not None:
            return score <= goal.value
        case "exactly" if goal.value is not None:
            return score == goal.value
        case "between" if goal.min is not None and goal.max is not None:
            return goal.min <= score <= goal.max
    raise ValueError(f"incomplete goal: {goal}")


def measurable_status(
    goal: Goal, score: Decimal | None, week: date, current_week: date
) -> MeasurableStatus:
    """A missing score is pending in the current week and off track once the week has closed."""
    if score is None:
        return "pending" if week >= current_week else "off_track"
    return "on_track" if meets_goal(goal, score) else "off_track"
