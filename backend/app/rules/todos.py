from collections.abc import Iterable
from dataclasses import dataclass
from datetime import date, datetime
from fractions import Fraction

from app.rules.rounding import whole_percent
from app.rules.weeks import week_end, week_start

COMPLETION_TARGET = Fraction(9, 10)


@dataclass(frozen=True)
class TodoFacts:
    id: str
    due_date: date
    done_at: datetime | None


@dataclass(frozen=True)
class Completion:
    due: int
    done: int
    rate_percent: int
    meets_target: bool


def completion_for_week(todos: Iterable[TodoFacts], week: date) -> Completion | None:
    """To-Dos due in `week` that were done by the end of it. None when nothing was due.

    Done after the due week counts as not done; done in an earlier week counts.
    """
    due = [todo for todo in todos if week_start(todo.due_date) == week]
    if not due:
        return None
    deadline = week_end(week)
    done = sum(1 for todo in due if todo.done_at is not None and todo.done_at < deadline)
    return Completion(
        due=len(due),
        done=done,
        rate_percent=whole_percent(done, len(due)),
        # The exact ratio, not the rounded percent: 89.5% rounds to 90 but misses.
        meets_target=Fraction(done, len(due)) >= COMPLETION_TARGET,
    )


def is_overdue(todo: TodoFacts, today: date) -> bool:
    """Not done and due before today. Due today is not overdue."""
    return todo.done_at is None and todo.due_date < today
