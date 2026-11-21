from collections.abc import Sequence

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app import models


async def users_by_id(session: AsyncSession) -> dict[str, models.User]:
    # One company of a handful of users: loading all is simpler than joining per query.
    return {u.id: u for u in await all_users(session)}


async def all_users(session: AsyncSession) -> Sequence[models.User]:
    return (await session.scalars(select(models.User).order_by(models.User.id))).all()


async def get_user(session: AsyncSession, user_id: str) -> models.User | None:
    return await session.get(models.User, user_id)
