from datetime import UTC, date, datetime, timedelta

import pytest

from app.rules.weeks import (
    last_closed_week,
    local_date,
    quarter_of,
    week_end,
    week_of,
    week_start,
    weeks_ending,
)


def utc(text: str) -> datetime:
    return datetime.fromisoformat(text).replace(tzinfo=UTC)


@pytest.mark.parametrize(
    ("instant", "week"),
    [
        # Sunday 23:59:59 CST is still the old week; Monday 00:00:00 CST starts the new one.
        ("2026-11-09T05:59:59", date(2026, 11, 2)),
        ("2026-11-09T06:00:00", date(2026, 11, 9)),
        # Before the Nov 1 DST change Chicago is UTC-5: Monday 00:00 CDT is 05:00 UTC.
        ("2026-10-26T04:59:59", date(2026, 10, 19)),
        ("2026-10-26T05:00:00", date(2026, 10, 26)),
        # t11's done_at: Sun Nov 1 23:30 CST. A fixed -5h offset would say Monday.
        ("2026-11-02T05:30:00", date(2026, 10, 26)),
    ],
)
def test_week_of_uses_company_time_across_dst(instant: str, week: date) -> None:
    assert week_of(utc(instant)) == week


def test_week_end_is_next_monday_midnight_chicago() -> None:
    assert week_end(date(2026, 11, 2)) == utc("2026-11-09T06:00:00")
    # The week containing the DST change is 169 hours long.
    assert week_end(date(2026, 10, 26)) - week_end(date(2026, 10, 19)) == timedelta(hours=169)


def test_week_start_of_a_sunday_is_the_monday_before() -> None:
    assert week_start(date(2026, 11, 1)) == date(2026, 10, 26)
    assert week_start(date(2026, 11, 2)) == date(2026, 11, 2)


def test_local_date_rejects_naive_datetimes() -> None:
    with pytest.raises(ValueError):
        local_date(datetime(2026, 11, 11, 15))  # noqa: DTZ001


def test_last_closed_week_is_the_full_week_before_the_current_one() -> None:
    assert last_closed_week(utc("2026-11-11T15:00:00")) == date(2026, 11, 2)
    # Monday 00:00 local: the week just ended is now the last closed week.
    assert last_closed_week(utc("2026-11-09T06:00:00")) == date(2026, 11, 2)


def test_scorecard_window_is_13_weeks_ending_with_current() -> None:
    weeks = weeks_ending(date(2026, 11, 9))
    assert len(weeks) == 13
    assert weeks[0] == date(2026, 8, 17)
    assert weeks[-1] == date(2026, 11, 9)


@pytest.mark.parametrize(
    ("day", "quarter"),
    [
        (date(2026, 9, 30), "2026-Q3"),
        (date(2026, 10, 1), "2026-Q4"),
        (date(2026, 12, 31), "2026-Q4"),
        (date(2027, 1, 1), "2027-Q1"),
    ],
)
def test_quarter_is_a_calendar_quarter(day: date, quarter: str) -> None:
    assert quarter_of(day) == quarter
