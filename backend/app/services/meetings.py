from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app import models
from app.services.access import TeamAccess


async def active_meeting_id(session: AsyncSession, access: TeamAccess) -> str | None:
    """The team's running meeting, so Issues solved and To-Dos added in it are linked."""
    return await session.scalar(
        select(models.Meeting.id).where(
            models.Meeting.team_id == access.team_id, models.Meeting.ended_at.is_(None)
        )
    )
