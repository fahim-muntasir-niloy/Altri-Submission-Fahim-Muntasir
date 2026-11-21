"""The one place team membership and roles are checked.

Every team route depends on `TeamRead` or `TeamWrite`, and every service function takes the
resulting `TeamAccess`, so team data can't be queried without passing this check.
"""

from typing import Annotated

from fastapi import Depends
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app import models
from app.dependencies.auth import CurrentUser
from app.dependencies.db import Session
from app.services.access import TeamAccess
from app.utils.errors import ApiError
from app.utils.params import PathId


async def resolve_team_access(session: AsyncSession, user: models.User, team_id: str) -> TeamAccess:
    """The check itself, shared by HTTP routes and the meeting WebSocket."""
    team = await session.get(models.Team, team_id)
    if user.role == "admin":
        if team is None:
            raise ApiError(404, "not_found", "Team not found")
        return TeamAccess(user=user, team=team)

    membership = await session.scalar(
        select(models.Membership).where(
            models.Membership.user_id == user.id, models.Membership.team_id == team_id
        )
    )
    # Same answer for "not yours" and "doesn't exist", so team ids can't be probed.
    if team is None or membership is None:
        raise ApiError(403, "forbidden", "You don't have access to this team")
    return TeamAccess(user=user, team=team)


async def team_access(team_id: PathId, user: CurrentUser, session: Session) -> TeamAccess:
    return await resolve_team_access(session, user, team_id)


async def team_write_access(access: Annotated[TeamAccess, Depends(team_access)]) -> TeamAccess:
    if access.user.role == "observer":
        raise ApiError(403, "forbidden", "Observers can't change data")
    return access


TeamRead = Annotated[TeamAccess, Depends(team_access)]
TeamWrite = Annotated[TeamAccess, Depends(team_write_access)]
