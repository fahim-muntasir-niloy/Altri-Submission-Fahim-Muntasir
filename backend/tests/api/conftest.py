from collections.abc import Callable, Iterator

import pytest
from fastapi.testclient import TestClient

from app.core.config import get_settings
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


SetNow = Callable[[str], None]


@pytest.fixture
def set_now(monkeypatch: pytest.MonkeyPatch) -> Iterator[SetNow]:
    """Move APP_NOW during a test (e.g. to see a section timer reset)."""

    def move(iso: str) -> None:
        monkeypatch.setenv("APP_NOW", iso)
        get_settings.cache_clear()

    yield move
    monkeypatch.delenv("APP_NOW", raising=False)
    get_settings.cache_clear()
