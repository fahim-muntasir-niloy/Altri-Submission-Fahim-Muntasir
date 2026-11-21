from collections.abc import Iterator

import pytest
from sqlalchemy import Connection, Engine, create_engine

from app.cli import seed
from app.core.config import get_settings


@pytest.fixture(scope="session")
def engine() -> Iterator[Engine]:
    engine = create_engine(get_settings().sqlalchemy_url)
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
