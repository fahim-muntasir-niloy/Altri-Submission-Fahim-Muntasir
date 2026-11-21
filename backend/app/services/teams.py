from collections.abc import Sequence

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app import models
from app.schemas.teams import MemberOut
from app.services.access import TeamAccess


async def teams_for(session: AsyncSession, user: models.User) -> Sequence[models.Team]:
    """Every team for Admins, otherwise the user's own teams."""
    query = select(models.Team).order_by(models.Team.name)
    if user.role != "admin":
        query = query.join(models.Membership).where(models.Membership.user_id == user.id)
    return (await session.scalars(query)).all()


async def members(session: AsyncSession, access: TeamAccess) -> list[MemberOut]:
    users = await session.scalars(
        select(models.User)
        .join(models.Membership)
        .where(models.Membership.team_id == access.team_id)
        .order_by(models.User.name)
    )
    return [MemberOut(id=u.id, name=u.name, role=u.role, can_own=can_own(u)) for u in users.all()]


def can_own(user: models.User) -> bool:
    return user.role in ("admin", "team_member")


async def is_owner_candidate(session: AsyncSession, access: TeamAccess, user_id: str) -> bool:
    """A team member who is an Admin or Team Member (brief: To-Do owner choices)."""
    user = await session.scalar(
        select(models.User)
        .join(models.Membership)
        .where(models.Membership.team_id == access.team_id, models.User.id == user_id)
    )
    return user is not None and can_own(user)
