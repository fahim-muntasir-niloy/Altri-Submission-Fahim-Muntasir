"""Declarative base and shared column/constraint helpers.

Integrity rules live in the models as DB constraints, not only in the API.
"""

from sqlalchemy import CheckConstraint, DateTime, MetaData, text
from sqlalchemy.orm import DeclarativeBase
from sqlalchemy.sql.elements import TextClause


class Base(DeclarativeBase):
    # Deterministic constraint names so migrations can reference and drop them.
    metadata = MetaData(
        naming_convention={
            "ix": "ix_%(table_name)s_%(column_0_N_name)s",
            "uq": "uq_%(table_name)s_%(column_0_N_name)s",
            "ck": "ck_%(table_name)s_%(constraint_name)s",
            "fk": "fk_%(table_name)s_%(column_0_N_name)s_%(referred_table_name)s",
            "pk": "pk_%(table_name)s",
        }
    )


Timestamp = DateTime(timezone=True)


def generated_id(prefix: str) -> TextClause:
    # Seed ids look like "i7"; generated ones carry a uuid so they never collide.
    return text(f"'{prefix}_' || replace(gen_random_uuid()::text, '-', '')")


def not_blank(column: str) -> CheckConstraint:
    return CheckConstraint(f"length(btrim({column})) > 0", name=f"{column}_not_blank")


def is_monday(column: str) -> CheckConstraint:
    return CheckConstraint(f"extract(isodow from {column}) = 1", name=f"{column}_is_monday")
