from datetime import UTC, datetime
from decimal import Decimal

from app.rules.issues import IssueFacts, unsolved_in_order
from app.rules.meetings import meeting_rating


def issue(id: str, priority: int | None, created_day: int, solved: bool = False) -> IssueFacts:
    created = datetime(2026, 10, created_day, 15, tzinfo=UTC)
    return IssueFacts(id, priority, created, created if solved else None)


def test_priority_high_to_low_then_no_priority_last() -> None:
    issues = [issue("none", None, 1), issue("p1", 1, 2), issue("p5", 5, 3), issue("p3", 3, 4)]
    assert [i.id for i in unsolved_in_order(issues)] == ["p5", "p3", "p1", "none"]


def test_oldest_first_within_a_priority() -> None:
    issues = [issue("newer", 4, 20), issue("older", 4, 10), issue("np_new", None, 9)]
    issues.append(issue("np_old", None, 2))
    assert [i.id for i in unsolved_in_order(issues)] == ["older", "newer", "np_old", "np_new"]


def test_solved_issues_are_left_out() -> None:
    issues = [issue("open", 2, 1), issue("solved", 5, 1, solved=True)]
    assert [i.id for i in unsolved_in_order(issues)] == ["open"]


def test_rating_is_mean_to_one_decimal_half_up() -> None:
    assert meeting_rating([8, 9, 8, 8]) == Decimal("8.3")  # 8.25
    assert meeting_rating([8, 9, 7]) == Decimal("8.0")


def test_no_ratings_means_no_score() -> None:
    assert meeting_rating([]) is None
