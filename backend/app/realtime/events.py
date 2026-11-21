"""Change events, published through Postgres NOTIFY.

`pg_notify` runs inside the writer's transaction, so an event is delivered only if the change
commits, and every backend process listening on the channel receives it.
"""

import json
from typing import Literal

from pydantic import BaseModel
from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

CHANNEL = "team_events"

# Query keys the frontend refetches; "meeting" means the server pushes the meeting's state.
EventKey = Literal["scorecard", "issues", "todos", "meeting"]


class TeamEvent(BaseModel):
    team_id: str
    keys: list[EventKey]
    meeting_id: str | None = None


async def publish(
    session: AsyncSession,
    team_id: str,
    keys: list[EventKey],
    meeting_id: str | None = None,
) -> None:
    """Call before commit. Adds "meeting" when the change belongs to a meeting."""
    if meeting_id is not None and "meeting" not in keys:
        keys = [*keys, "meeting"]
    event = TeamEvent(team_id=team_id, keys=keys, meeting_id=meeting_id)
    await session.execute(
        text("SELECT pg_notify(:channel, :payload)"),
        {"channel": CHANNEL, "payload": json.dumps(event.model_dump())},
    )
