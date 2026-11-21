"""Tests run against their own database (`<dev db>_test`, or TEST_DATABASE_URL), created and
migrated once per session, so they never touch dev data and need no manual setup.
"""

import os
from collections.abc import Iterator
from pathlib import Path

import pytest
from alembic import command
from alembic.config import Config
from sqlalchemy import Connection, Engine, create_engine, text
from sqlalchemy.engine import URL, make_url

from app.cli import seed
from app.core.config import get_settings


def _test_database_url() -> URL:
    if explicit := os.environ.get("TEST_DATABASE_URL"):
        return make_url(explicit).set(drivername="postgresql+psycopg")
    dev = make_url(get_settings().sqlalchemy_url)
    return dev.set(database=f"{dev.database}_test")


# Before anything reads settings for real: point the app, seed and Alembic at the test DB.
TEST_DATABASE_URL = _test_database_url()
os.environ["DATABASE_URL"] = TEST_DATABASE_URL.render_as_string(hide_password=False)
get_settings.cache_clear()


def _create_database_if_missing(url: URL) -> None:
    admin = create_engine(url.set(database="postgres"), isolation_level="AUTOCOMMIT")
    with admin.connect() as conn:
        exists = conn.scalar(
            text("SELECT 1 FROM pg_database WHERE datname = :name"), {"name": url.database}
        )
        if not exists:
            conn.execute(text(f'CREATE DATABASE "{url.database}"'))
    admin.dispose()


@pytest.fixture(scope="session", autouse=True)
def test_database() -> None:
    _create_database_if_missing(TEST_DATABASE_URL)
    command.upgrade(Config(str(Path(__file__).resolve().parents[1] / "alembic.ini")), "head")


@pytest.fixture(scope="session")
def engine(test_database: None) -> Iterator[Engine]:
    engine = create_engine(TEST_DATABASE_URL)
    yield engine
    engine.dispose()


@pytest.fixture
def seeded(engine: Engine) -> Iterator[Connection]:
    """A freshly seeded database inside a transaction that is rolled back afterwards.

    TRUNCATE is transactional in Postgres, so tests never leave changes behind and
    don't depend on each other's order.
    """
    with engine.connect() as conn:
        transaction = conn.begin()
        seed.reset(conn)
        seed.load(conn, seed.read_seed())
        yield conn
        transaction.rollback()


@pytest.fixture
def fresh_seed(engine: Engine) -> None:
    """Reset and seed, committed: for API tests, where the app uses its own connections."""
    with engine.begin() as conn:
        seed.reset(conn)
        seed.load(conn, seed.read_seed())
