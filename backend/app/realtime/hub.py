"""Open meeting sockets in this process, and fan-out of events to them."""

import asyncio
import logging
from dataclasses import dataclass, field
from typing import Any

from fastapi import WebSocket
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker

from app import models
from app.core import clock
from app.realtime.events import TeamEvent
from app.services.access import TeamAccess
from app.services.meetings import meeting_out

log = logging.getLogger(__name__)

ALL_KEYS = ["scorecard", "issues", "todos"]


@dataclass(eq=False)
class Subscriber:
    websocket: WebSocket
    access: TeamAccess
    meeting_id: str


def meeting_message(state: Any) -> dict[str, Any]:
    return {"type": "meeting", "meeting": state.model_dump(mode="json")}


def invalidate_message(keys: list[str]) -> dict[str, Any]:
    return {"type": "invalidate", "keys": keys}


@dataclass
class Hub:
    sessionmaker: async_sessionmaker[AsyncSession]
    _by_team: dict[str, set[Subscriber]] = field(default_factory=dict)

    def add(self, subscriber: Subscriber) -> None:
        self._by_team.setdefault(subscriber.access.team_id, set()).add(subscriber)

    def remove(self, subscriber: Subscriber) -> None:
        subscribers = self._by_team.get(subscriber.access.team_id, set())
        subscribers.discard(subscriber)
        if not subscribers:
            self._by_team.pop(subscriber.access.team_id, None)

    async def dispatch(self, event: TeamEvent) -> None:
        subscribers = list(self._by_team.get(event.team_id, ()))
        if not subscribers:
            return
        data_keys = [k for k in event.keys if k != "meeting"]
        if data_keys:
            await self._send(subscribers, invalidate_message(data_keys))
        if "meeting" in event.keys and event.meeting_id is not None:
            watching = [s for s in subscribers if s.meeting_id == event.meeting_id]
            if watching:
                # The state isn't user-specific, so load it once for everyone watching.
                state = await self._state(watching[0].access, event.meeting_id)
                if state is not None:
                    await self._send(watching, meeting_message(state))

    async def resync_all(self) -> None:
        """After the listener reconnects, events may have been missed: send fresh state."""
        for subscribers in list(self._by_team.values()):
            for subscriber in list(subscribers):
                await self._send([subscriber], invalidate_message(ALL_KEYS))
                state = await self._state(subscriber.access, subscriber.meeting_id)
                if state is not None:
                    await self._send([subscriber], meeting_message(state))

    async def _state(self, access: TeamAccess, meeting_id: str) -> Any:
        async with self.sessionmaker() as session:
            meeting = await session.scalar(
                select(models.Meeting).where(
                    models.Meeting.id == meeting_id, models.Meeting.team_id == access.team_id
                )
            )
            if meeting is None:
                return None
            return await meeting_out(session, access, meeting, clock.now(), clock.real_now())

    async def _send(self, subscribers: list[Subscriber], message: dict[str, Any]) -> None:
        results = await asyncio.gather(
            *(s.websocket.send_json(message) for s in subscribers), return_exceptions=True
        )
        for subscriber, result in zip(subscribers, results, strict=True):
            if isinstance(result, Exception):
                # A closed socket; its own handler removes it too, this just stops retries.
                log.debug("dropping socket after send failed: %s", result)
                self.remove(subscriber)
