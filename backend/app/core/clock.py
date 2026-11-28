"""The only source of "now" for business logic. Never call datetime.now() elsewhere."""

from datetime import UTC, date, datetime

from app.core.config import get_settings
from app.rules.weeks import local_date


def now() -> datetime:
    return get_settings().app_now.astimezone(UTC)


def today() -> date:
    """The date of APP_NOW in company time, used for overdue and past-due checks."""
    return local_date(now())


def real_now() -> datetime:
    """The system clock, only to measure how long a meeting has run (its section timer).

    APP_NOW is fixed, so meeting times can't come from it alone: every section would start
    at the same instant and the timer would never move. A meeting's clock starts at APP_NOW
    and advances by real elapsed time (`rules.meetings.meeting_now`). Never use this for
    business rules.
    """
    return datetime.now(UTC)
