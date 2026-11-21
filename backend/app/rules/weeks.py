"""Company-time calendar: weeks run Monday 00:00 to Sunday 23:59:59 in America/Chicago."""

from datetime import UTC, date, datetime, time, timedelta
from zoneinfo import ZoneInfo

COMPANY_TZ = ZoneInfo("America/Chicago")
SCORECARD_WEEKS = 13


def local_date(instant: datetime) -> date:
    if instant.tzinfo is None:
        raise ValueError("instant must be timezone-aware")
    return instant.astimezone(COMPANY_TZ).date()


def week_start(day: date) -> date:
    """The Monday of the week containing a company-time date."""
    return day - timedelta(days=day.weekday())


def week_of(instant: datetime) -> date:
    return week_start(local_date(instant))


def week_end(week: date) -> datetime:
    """Exclusive end of a week in UTC: the next Monday 00:00 company time.

    Same as "Sunday 23:59:59 inclusive" but also correct for sub-second timestamps.
    Built through zoneinfo, so a week that contains a DST change is 167 or 169 hours.
    """
    next_monday = week + timedelta(days=7)
    return datetime.combine(next_monday, time.min, tzinfo=COMPANY_TZ).astimezone(UTC)


def last_closed_week(now: datetime) -> date:
    """The full week before the current one."""
    return week_of(now) - timedelta(days=7)


def weeks_ending(last: date, count: int = SCORECARD_WEEKS) -> list[date]:
    """`count` week starts, oldest first, ending with `last`."""
    return [last - timedelta(days=7 * offset) for offset in reversed(range(count))]


def quarter_of(day: date) -> str:
    return f"{day.year}-Q{(day.month - 1) // 3 + 1}"
