from collections.abc import Iterator
from datetime import UTC, date, datetime

import pytest
from pydantic import ValidationError

from app.core import clock
from app.core.config import get_settings


@pytest.fixture(autouse=True)
def fresh_settings() -> Iterator[None]:
    get_settings.cache_clear()
    yield
    get_settings.cache_clear()


def test_default_now_is_seed_now(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.delenv("APP_NOW", raising=False)
    assert clock.now() == datetime(2026, 11, 11, 15, 0, tzinfo=UTC)


def test_app_now_override_is_returned_in_utc(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv("APP_NOW", "2026-11-11T09:00:00-06:00")
    now = clock.now()
    assert now == datetime(2026, 11, 11, 15, 0, tzinfo=UTC)
    assert now.utcoffset() is not None and now.utcoffset().total_seconds() == 0


def test_naive_app_now_is_rejected(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv("APP_NOW", "2026-11-11T15:00:00")
    with pytest.raises(ValidationError):
        clock.now()


def test_today_uses_company_date_not_utc_date(monkeypatch: pytest.MonkeyPatch) -> None:
    # 04:00 UTC on Nov 12 is still 10 PM on Nov 11 in Chicago.
    monkeypatch.setenv("APP_NOW", "2026-11-12T04:00:00Z")
    assert clock.today() == date(2026, 11, 11)


def test_today_rolls_over_at_chicago_midnight(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv("APP_NOW", "2026-11-12T06:00:00Z")
    assert clock.today() == date(2026, 11, 12)
