from collections.abc import Iterable
from dataclasses import dataclass
from datetime import datetime


@dataclass(frozen=True)
class IssueFacts:
    id: str
    priority: int | None
    created_at: datetime
    solved_at: datetime | None


def _issue_order_key(issue: IssueFacts) -> tuple[bool, int, datetime, str]:
    # No priority sorts after 1. The id tiebreak keeps equal Issues in a stable order.
    return (issue.priority is None, -(issue.priority or 0), issue.created_at, issue.id)


def unsolved_in_order(issues: Iterable[IssueFacts]) -> list[IssueFacts]:
    """Priority 5 first down to 1, then no priority; oldest first within a priority."""
    return sorted((i for i in issues if i.solved_at is None), key=_issue_order_key)
