"""The meeting WebSocket: state on connect, then every attendee follows each change."""

from typing import Any

import pytest
from fastapi.testclient import TestClient
from starlette.testclient import WebSocketTestSession
from starlette.websockets import WebSocketDisconnect

from tests.api.conftest import AsUser

LEAD = "/teams/team_lead"


def token(as_user: AsUser, user: str) -> str:
    return as_user(user)["Authorization"].removeprefix("Bearer ")


def socket_url(meeting_id: str, token: str, team: str = "team_lead") -> str:
    return f"/teams/{team}/meetings/{meeting_id}/ws?token={token}"


def start_meeting(client: TestClient, as_user: AsUser) -> str:
    response = client.post(f"{LEAD}/meetings", headers=as_user("u3"))
    assert response.status_code == 201
    return response.json()["id"]


def next_of_type(ws: WebSocketTestSession, kind: str) -> dict[str, Any]:
    """Skip messages of other types (an action can send both an invalidation and state)."""
    while True:
        message = ws.receive_json()
        if message["type"] == kind:
            return message


def test_connect_sends_current_state(client: TestClient, as_user: AsUser) -> None:
    meeting_id = start_meeting(client, as_user)
    with client.websocket_connect(socket_url(meeting_id, token(as_user, "u2"))) as ws:
        first = ws.receive_json()
    assert first["type"] == "meeting"
    assert first["meeting"]["id"] == meeting_id
    assert first["meeting"]["section"] == "scorecard"
    assert first["meeting"]["server_now"] == "2026-11-11T15:00:00Z"


def test_every_attendee_follows_the_facilitator(client: TestClient, as_user: AsUser) -> None:
    meeting_id = start_meeting(client, as_user)
    with (
        client.websocket_connect(socket_url(meeting_id, token(as_user, "u2"))) as member,
        client.websocket_connect(socket_url(meeting_id, token(as_user, "u5"))) as observer,
    ):
        member.receive_json()
        observer.receive_json()

        client.patch(
            f"{LEAD}/meetings/{meeting_id}", json={"section": "ids"}, headers=as_user("u3")
        )

        for ws in (member, observer):
            state = next_of_type(ws, "meeting")["meeting"]
            assert state["section"] == "ids"


def test_late_join_gets_the_current_section(client: TestClient, as_user: AsUser) -> None:
    meeting_id = start_meeting(client, as_user)
    client.patch(
        f"{LEAD}/meetings/{meeting_id}", json={"section": "conclude"}, headers=as_user("u3")
    )
    with client.websocket_connect(socket_url(meeting_id, token(as_user, "u3"))) as ws:
        assert ws.receive_json()["meeting"]["section"] == "conclude"


def test_team_data_changes_invalidate_and_meeting_work_updates_state(
    client: TestClient, as_user: AsUser
) -> None:
    meeting_id = start_meeting(client, as_user)
    headers = as_user("u2")
    with client.websocket_connect(socket_url(meeting_id, token(as_user, "u5"))) as ws:
        ws.receive_json()

        client.put(f"{LEAD}/measurables/m1/scores/2026-11-02", json={"value": 3}, headers=headers)
        assert ws.receive_json() == {"type": "invalidate", "keys": ["scorecard"]}

        todo = client.post(
            f"{LEAD}/issues/i1/todos", json={"title": "Call", "owner_id": "u3"}, headers=headers
        ).json()
        assert ws.receive_json() == {"type": "invalidate", "keys": ["todos"]}
        state = next_of_type(ws, "meeting")["meeting"]
        assert [t["id"] for t in state["todos_created"]] == [todo["id"]]


def test_end_is_pushed_to_everyone(client: TestClient, as_user: AsUser) -> None:
    meeting_id = start_meeting(client, as_user)
    with client.websocket_connect(socket_url(meeting_id, token(as_user, "u2"))) as ws:
        ws.receive_json()
        client.post(f"{LEAD}/meetings/{meeting_id}/end", headers=as_user("u3"))
        assert next_of_type(ws, "meeting")["meeting"]["ended_at"] == "2026-11-11T15:00:00Z"


@pytest.mark.parametrize(
    ("user", "team", "meeting", "code"),
    [
        (None, "team_lead", "real", 4401),  # not signed in
        ("u6", "team_lead", "real", 4403),  # Sales only
        ("u6", "team_sales", "real", 4404),  # Lead meeting under the Sales URL
        ("u2", "team_lead", "mt_missing", 4404),
    ],
)
def test_socket_enforces_access(
    client: TestClient, as_user: AsUser, user: str | None, team: str, meeting: str, code: int
) -> None:
    meeting_id = start_meeting(client, as_user) if meeting == "real" else meeting
    user_token = token(as_user, user) if user else "forged.token"
    with (
        pytest.raises(WebSocketDisconnect) as closed,
        client.websocket_connect(socket_url(meeting_id, user_token, team)) as ws,
    ):
        ws.receive_json()
    assert closed.value.code == code
