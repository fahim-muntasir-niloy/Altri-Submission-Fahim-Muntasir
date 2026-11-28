from collections.abc import Callable, Iterator
from datetime import UTC, datetime, timedelta

import pytest
from fastapi.testclient import TestClient

from app.core import clock
from app.main import app

AsUser = Callable[[str], dict[str, str]]


@pytest.fixture
def client(fresh_seed: None) -> Iterator[TestClient]:
    with TestClient(app) as client:
        yield client


@pytest.fixture
def as_user(client: TestClient) -> AsUser:
    """Sign in through the real endpoint and return the auth header."""

    def headers(user_id: str) -> dict[str, str]:
        response = client.post("/auth/login", json={"user_id": user_id})
        assert response.status_code == 200, response.text
        return {"Authorization": f"Bearer {response.json()['token']}"}

    return headers


class RealClock:
    """Stands in for the system clock that meeting timers run on."""

    def __init__(self) -> None:
        # Deliberately far from APP_NOW: meeting times must not depend on the real date.
        self.at = datetime(2030, 3, 4, 12, 0, tzinfo=UTC)

    def advance(self, **delta: float) -> None:
        self.at += timedelta(**delta)


@pytest.fixture(autouse=True)
def real_clock(monkeypatch: pytest.MonkeyPatch) -> RealClock:
    """Freeze real time so meeting timestamps are exact; tests move it with `advance`."""
    fake = RealClock()
    monkeypatch.setattr(clock, "real_now", lambda: fake.at)
    return fake
