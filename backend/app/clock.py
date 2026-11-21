"""The only source of "now" for business logic. Never call datetime.now() elsewhere."""

from datetime import UTC, date, datetime
from zoneinfo import ZoneInfo

from app.config import get_settings

COMPANY_TZ = ZoneInfo("America/Chicago")


def now() -> datetime:
    return get_settings().app_now.astimezone(UTC)


def today() -> date:
    """The date of APP_NOW in company time, used for overdue and past-due checks."""
    return now().astimezone(COMPANY_TZ).date()
