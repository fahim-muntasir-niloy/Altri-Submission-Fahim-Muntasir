"""The meeting WebSocket: full state on connect, then pushed updates.

Clients send nothing; all writes go through REST. Close codes: 4401 not signed in,
4403 no access to the team, 4404 no such meeting.
"""

from typing import Annotated

from fastapi import APIRouter, Query, WebSocket, WebSocketDisconnect

from app.core import clock
from app.dependencies.access import resolve_team_access
from app.dependencies.auth import user_for_token
from app.realtime.hub import Hub, Subscriber, meeting_message
from app.services import meetings
from app.utils.errors import ApiError
from app.utils.params import PathId

router = APIRouter()


@router.websocket("/teams/{team_id}/meetings/{meeting_id}/ws")
async def meeting_socket(
    websocket: WebSocket,
    team_id: PathId,
    meeting_id: PathId,
    token: Annotated[str, Query(description="Token from POST /auth/login")] = "",
) -> None:
    await websocket.accept()
    hub: Hub = websocket.app.state.hub
    try:
        async with websocket.app.state.sessionmaker() as session:
            user = await user_for_token(session, token)
            access = await resolve_team_access(session, user, team_id)
            await meetings.get_meeting(session, access, meeting_id, clock.now(), clock.real_now())
    except ApiError as error:
        await websocket.close(code=4000 + error.status, reason=error.message)
        return

    subscriber = Subscriber(websocket=websocket, access=access, meeting_id=meeting_id)
    # Subscribe before loading the first state, so no change between the two is missed.
    hub.add(subscriber)
    try:
        async with websocket.app.state.sessionmaker() as session:
            state = await meetings.get_meeting(
                session, access, meeting_id, clock.now(), clock.real_now()
            )
        await websocket.send_json(meeting_message(state))
        while True:
            await websocket.receive_text()
    except WebSocketDisconnect:
        pass
    finally:
        hub.remove(subscriber)
