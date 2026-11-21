"""One LISTEN connection per app process, feeding events to the hub."""

import asyncio
import logging

import psycopg
from pydantic import ValidationError

from app.core.config import get_settings
from app.realtime.events import CHANNEL, TeamEvent
from app.realtime.hub import Hub

log = logging.getLogger(__name__)

RETRY_SECONDS = 1.0


async def listen(hub: Hub) -> None:
    """Runs for the app's lifetime. Reconnects on failure and resyncs sockets afterwards."""
    reconnecting = False
    while True:
        try:
            async with await psycopg.AsyncConnection.connect(
                get_settings().libpq_url, autocommit=True
            ) as conn:
                await conn.execute(f"LISTEN {CHANNEL}")
                if reconnecting:
                    await hub.resync_all()
                    reconnecting = False
                async for notification in conn.notifies():
                    try:
                        event = TeamEvent.model_validate_json(notification.payload)
                    except ValidationError:
                        log.warning("ignoring malformed event: %s", notification.payload)
                        continue
                    # Sequential on purpose: states reach clients in commit order.
                    await hub.dispatch(event)
        except asyncio.CancelledError:
            raise
        except Exception:
            log.exception("event listener lost its connection; retrying")
            reconnecting = True
            await asyncio.sleep(RETRY_SECONDS)
