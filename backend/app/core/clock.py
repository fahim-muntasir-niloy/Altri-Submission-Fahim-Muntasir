"""The only source of "now" for business logic. Never call datetime.now() elsewhere."""

from datetime import UTC, date, datetime

from app.core.config import get_settings
from app.rules.weeks import local_date


def now() -> datetime:
    return get_settings().app_now.astimezone(UTC)


def today() -> date:
    """The date of APP_NOW in company time, used for overdue and past-due checks."""
    return local_date(now())
