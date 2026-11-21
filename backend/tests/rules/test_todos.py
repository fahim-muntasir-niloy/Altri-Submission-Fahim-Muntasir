from datetime import UTC, date, datetime

from app.rules.todos import Completion, TodoFacts, completion_for_week, is_overdue

WEEK = date(2026, 11, 2)  # Mon Nov 2 .. Sun Nov 8, ends 2026-11-09T06:00Z


def utc(text: str) -> datetime:
    return datetime.fromisoformat(text).replace(tzinfo=UTC)


def todo(id: str, due: date, done_at: str | None = None) -> TodoFacts:
    return TodoFacts(id=id, due_date=due, done_at=utc(done_at) if done_at else None)


def test_exactly_90_percent_meets_target() -> None:
    todos = [todo(f"t{n}", date(2026, 11, 4), "2026-11-04T12:00:00") for n in range(9)]
    todos.append(todo("t9", date(2026, 11, 4)))
    assert completion_for_week(todos, WEEK) == Completion(10, 9, 90, True)


def test_target_uses_exact_ratio_not_rounded_percent() -> None:
    # 179/200 = 89.5% rounds to 90 but misses the target.
    todos = [todo(f"d{n}", date(2026, 11, 4), "2026-11-04T12:00:00") for n in range(179)]
    todos += [todo(f"n{n}", date(2026, 11, 4)) for n in range(21)]
    result = completion_for_week(todos, WEEK)
    assert result is not None
    assert result.rate_percent == 90
    assert result.meets_target is False


def test_done_by_sunday_2359_local_counts_and_monday_0000_does_not() -> None:
    todos = [
        todo("sun", date(2026, 11, 6), "2026-11-09T05:59:59"),
        todo("mon", date(2026, 11, 8), "2026-11-09T06:00:00"),
    ]
    assert completion_for_week(todos, WEEK) == Completion(2, 1, 50, False)


def test_done_in_an_earlier_week_counts() -> None:
    todos = [todo("early", date(2026, 11, 6), "2026-10-30T12:00:00")]
    assert completion_for_week(todos, WEEK) == Completion(1, 1, 100, True)


def test_due_on_sunday_belongs_to_that_week_not_the_next() -> None:
    sunday_todo = todo("sun", date(2026, 11, 8))
    assert completion_for_week([sunday_todo], WEEK) == Completion(1, 0, 0, False)
    assert completion_for_week([sunday_todo], date(2026, 11, 9)) is None


def test_nothing_due_means_no_rate() -> None:
    assert completion_for_week([todo("other", date(2026, 11, 10))], WEEK) is None


def test_rate_rounds_half_up() -> None:
    todos = [todo("done", date(2026, 11, 4), "2026-11-04T12:00:00")]
    todos += [todo(f"n{n}", date(2026, 11, 4)) for n in range(7)]
    assert completion_for_week(todos, WEEK) == Completion(8, 1, 13, False)  # 12.5%


def test_overdue_only_when_not_done_and_due_before_today() -> None:
    today = date(2026, 11, 11)
    assert is_overdue(todo("late", date(2026, 11, 10)), today)
    assert not is_overdue(todo("due_today", date(2026, 11, 11)), today)
    assert not is_overdue(todo("done", date(2026, 11, 1), "2026-11-12T00:00:00"), today)
