from concurrent.futures import ThreadPoolExecutor
from typing import Any

import pytest
from fastapi.testclient import TestClient

from tests.api.conftest import AsUser, RealClock

MEETINGS = "/teams/team_lead/meetings"


def start(client: TestClient, as_user: AsUser, user: str = "u3") -> dict[str, Any]:
    response = client.post(MEETINGS, headers=as_user(user))
    assert response.status_code == 201, response.text
    return response.json()


def move_to(
    client: TestClient, as_user: AsUser, meeting_id: str, section: str, user: str = "u3"
) -> dict[str, Any]:
    response = client.patch(
        f"{MEETINGS}/{meeting_id}", json={"section": section}, headers=as_user(user)
    )
    assert response.status_code == 200, response.text
    return response.json()


def test_start_makes_caller_facilitator_in_scorecard(client: TestClient, as_user: AsUser) -> None:
    meeting = start(client, as_user)
    assert meeting["facilitator"]["id"] == "u3"
    assert meeting["section"] == "scorecard"
    assert meeting["section_started_at"] == meeting["server_now"] == "2026-11-11T15:00:00Z"
    assert [a["id"] for a in meeting["attendees"]] == ["u3"]
    assert meeting["agenda"] == [
        {"section": "scorecard", "minutes": 5},
        {"section": "ids", "minutes": 60},
        {"section": "conclude", "minutes": 10},
    ]
    active = client.get(f"{MEETINGS}/active", headers=as_user("u5")).json()
    assert active["id"] == meeting["id"]


def test_one_active_meeting_per_team(client: TestClient, as_user: AsUser) -> None:
    start(client, as_user)
    response = client.post(MEETINGS, headers=as_user("u2"))
    assert response.status_code == 409
    assert response.json()["error"]["code"] == "meeting_active"
    # Other teams are unaffected.
    assert client.post("/teams/team_sales/meetings", headers=as_user("u6")).status_code == 201


def test_concurrent_starts_create_one_meeting(client: TestClient, as_user: AsUser) -> None:
    headers = as_user("u2")
    with ThreadPoolExecutor(max_workers=6) as pool:
        codes = sorted(
            pool.map(lambda _: client.post(MEETINGS, headers=headers).status_code, range(6))
        )
    assert codes == [201] + [409] * 5


def test_no_active_meeting_is_404(client: TestClient, as_user: AsUser) -> None:
    assert client.get(f"{MEETINGS}/active", headers=as_user("u2")).status_code == 404


def test_observer_cannot_start_but_can_join(client: TestClient, as_user: AsUser) -> None:
    assert client.post(MEETINGS, headers=as_user("u5")).status_code == 403
    meeting = start(client, as_user)
    joined = client.post(f"{MEETINGS}/{meeting['id']}/attendees", headers=as_user("u5"))
    assert joined.status_code == 200
    assert {a["id"] for a in joined.json()["attendees"]} == {"u3", "u5"}
    again = client.post(f"{MEETINGS}/{meeting['id']}/attendees", headers=as_user("u5"))
    assert len(again.json()["attendees"]) == 2


def test_other_team_cannot_see_or_join(client: TestClient, as_user: AsUser) -> None:
    meeting = start(client, as_user)
    headers = as_user("u6")  # Sales only
    assert client.get(f"{MEETINGS}/{meeting['id']}", headers=headers).status_code == 403
    assert client.post(f"{MEETINGS}/{meeting['id']}/attendees", headers=headers).status_code == 403
    # A Sales URL with the Lead meeting's id finds nothing.
    response = client.get(f"/teams/team_sales/meetings/{meeting['id']}", headers=headers)
    assert response.status_code == 404


def test_only_facilitator_moves_sections(
    client: TestClient, as_user: AsUser, real_clock: RealClock
) -> None:
    meeting = start(client, as_user)
    response = client.patch(
        f"{MEETINGS}/{meeting['id']}", json={"section": "ids"}, headers=as_user("u2")
    )
    assert response.status_code == 403
    assert response.json()["error"]["code"] == "not_facilitator"

    real_clock.advance(minutes=7)
    moved = move_to(client, as_user, meeting["id"], "ids")
    assert (moved["section"], moved["section_started_at"]) == ("ids", "2026-11-11T15:07:00Z")

    # Choosing the current section again (a double click) keeps its timer.
    real_clock.advance(minutes=1)
    again = move_to(client, as_user, meeting["id"], "ids")
    assert again["section_started_at"] == "2026-11-11T15:07:00Z"
    assert again["server_now"] == "2026-11-11T15:08:00Z"

    # Any section, at any time, including back.
    assert move_to(client, as_user, meeting["id"], "scorecard")["section"] == "scorecard"


def test_section_timer_runs_on_real_time_while_app_now_stays_fixed(
    client: TestClient, as_user: AsUser, real_clock: RealClock
) -> None:
    meeting = start(client, as_user)
    real_clock.advance(minutes=6, seconds=15)

    # A refresh, or a second browser joining late, sees the same elapsed time.
    for user in ("u3", "u5"):
        state = client.get(f"{MEETINGS}/{meeting['id']}", headers=as_user(user)).json()
        assert state["section_started_at"] == "2026-11-11T15:00:00Z"
        assert state["server_now"] == "2026-11-11T15:06:15Z"  # Scorecard is over its 5 min
        assert state["section"] == "scorecard"  # and doesn't advance on its own
    # Business "now" is still APP_NOW.
    assert client.get("/health").json()["now"] == "2026-11-11T15:00:00Z"

    move_to(client, as_user, meeting["id"], "ids")
    real_clock.advance(minutes=64)
    ended = client.post(f"{MEETINGS}/{meeting['id']}/end", headers=as_user("u3")).json()
    assert ended["ended_at"] == ended["server_now"] == "2026-11-11T16:10:15Z"

    real_clock.advance(hours=1)
    summary = client.get(f"{MEETINGS}/{meeting['id']}/summary", headers=as_user("u5")).json()
    assert (summary["started_at"], summary["ended_at"]) == (
        "2026-11-11T15:00:00Z",
        "2026-11-11T16:10:15Z",
    )
    assert summary["scorecard_week"] == "2026-11-02"


def test_invalid_section_is_422(client: TestClient, as_user: AsUser) -> None:
    meeting = start(client, as_user)
    response = client.patch(
        f"{MEETINGS}/{meeting['id']}", json={"section": "lunch"}, headers=as_user("u3")
    )
    assert response.status_code == 422


def test_rating_rules(client: TestClient, as_user: AsUser) -> None:
    meeting = start(client, as_user)
    url = f"{MEETINGS}/{meeting['id']}/ratings/me"
    client.post(f"{MEETINGS}/{meeting['id']}/attendees", headers=as_user("u2"))
    client.post(f"{MEETINGS}/{meeting['id']}/attendees", headers=as_user("u5"))

    response = client.put(url, json={"rating": 8}, headers=as_user("u2"))
    assert (response.status_code, response.json()["error"]["code"]) == (409, "not_in_conclude")

    move_to(client, as_user, meeting["id"], "conclude")
    assert client.put(url, json={"rating": 8}, headers=as_user("u5")).status_code == 403
    response = client.put(url, json={"rating": 8}, headers=as_user("u1"))  # not attending
    assert (response.status_code, response.json()["error"]["code"]) == (409, "not_attending")
    for bad in (0, 11, 7.5):
        assert client.put(url, json={"rating": bad}, headers=as_user("u2")).status_code == 422

    client.put(url, json={"rating": 8}, headers=as_user("u2"))
    ratings = client.put(url, json={"rating": 9}, headers=as_user("u2")).json()["ratings"]
    assert ratings == [{"user_id": "u2", "rating": 9}]


def test_end_records_a_summary_that_later_edits_dont_change(
    client: TestClient, as_user: AsUser
) -> None:
    meeting = start(client, as_user)
    mid = meeting["id"]
    for user in ("u1", "u2", "u5"):
        client.post(f"{MEETINGS}/{mid}/attendees", headers=as_user(user))

    # IDS work inside the meeting is linked to it.
    headers = as_user("u2")
    client.post(
        "/teams/team_lead/issues/i1/solve", json={"resolution_note": "Hire"}, headers=headers
    )
    todo = client.post(
        "/teams/team_lead/issues/i1/todos",
        json={"title": "Post job", "owner_id": "u3"},
        headers=headers,
    ).json()
    state = client.get(f"{MEETINGS}/{mid}", headers=headers).json()
    assert [i["id"] for i in state["issues_solved"]] == ["i1"]
    assert [t["id"] for t in state["todos_created"]] == [todo["id"]]

    move_to(client, as_user, mid, "conclude")
    for user, rating in (("u1", 8), ("u2", 9), ("u3", 8), ("u3", 7)):
        client.put(f"{MEETINGS}/{mid}/ratings/me", json={"rating": rating}, headers=as_user(user))

    assert client.get(f"{MEETINGS}/{mid}/summary", headers=headers).status_code == 409
    assert client.post(f"{MEETINGS}/{mid}/end", headers=as_user("u2")).status_code == 403
    ended = client.post(f"{MEETINGS}/{mid}/end", headers=as_user("u3")).json()
    assert ended["ended_at"] == "2026-11-11T15:00:00Z"

    summary = client.get(f"{MEETINGS}/{mid}/summary", headers=as_user("u5")).json()
    assert summary["scorecard_week"] == "2026-11-02"
    assert summary["rating"] == 8.0  # (8 + 9 + 7) / 3
    assert [a["id"] for a in summary["attendees"]] == ["u1", "u2", "u3", "u5"]
    assert summary["issues_solved"] == [{"id": "i1", "title": "Hiring pipeline is slow"}]
    assert [t["id"] for t in summary["todos_created"]] == [todo["id"]]
    m1 = next(m for m in summary["measurables"] if m["measurable_id"] == "m1")
    assert (m1["name"], m1["status"]) == ("New deals closed", "off_track")

    # A later fix to the reviewed week's score leaves the recorded summary alone.
    client.put(
        "/teams/team_lead/measurables/m1/scores/2026-11-02", json={"value": 99}, headers=headers
    )
    again = client.get(f"{MEETINGS}/{mid}/summary", headers=headers).json()
    assert (
        next(m for m in again["measurables"] if m["measurable_id"] == "m1")["status"] == "off_track"
    )


def test_wrap_up_moves_to_conclude_and_opens_ratings(
    client: TestClient, as_user: AsUser, real_clock: RealClock
) -> None:
    meeting = start(client, as_user)
    url = f"{MEETINGS}/{meeting['id']}"
    client.post(f"{url}/attendees", headers=as_user("u2"))
    assert meeting["wrapping_up_at"] is None

    # Only the facilitator; an Observer is refused before that check.
    assert client.post(f"{url}/wrap-up", headers=as_user("u2")).status_code == 403
    assert client.post(f"{url}/wrap-up", headers=as_user("u5")).status_code == 403

    real_clock.advance(minutes=3)
    wrapping = client.post(f"{url}/wrap-up", headers=as_user("u3")).json()
    assert wrapping["wrapping_up_at"] == "2026-11-11T15:03:00Z"
    assert (wrapping["section"], wrapping["section_started_at"]) == (
        "conclude",
        "2026-11-11T15:03:00Z",
    )
    rated = client.put(f"{url}/ratings/me", json={"rating": 9}, headers=as_user("u2"))
    assert rated.status_code == 200

    # A second click keeps the first time.
    real_clock.advance(minutes=1)
    again = client.post(f"{url}/wrap-up", headers=as_user("u3")).json()
    assert again["wrapping_up_at"] == "2026-11-11T15:03:00Z"

    # Keep going stays in Conclude, where ratings stay open.
    kept = client.delete(f"{url}/wrap-up", headers=as_user("u3")).json()
    assert (kept["wrapping_up_at"], kept["section"]) == (None, "conclude")
    assert kept["section_started_at"] == "2026-11-11T15:03:00Z"


def test_wrap_up_in_conclude_keeps_its_timer_and_leaving_cancels_it(
    client: TestClient, as_user: AsUser, real_clock: RealClock
) -> None:
    meeting = start(client, as_user)
    url = f"{MEETINGS}/{meeting['id']}"
    move_to(client, as_user, meeting["id"], "conclude")
    real_clock.advance(minutes=4)
    wrapping = client.post(f"{url}/wrap-up", headers=as_user("u3")).json()
    assert wrapping["section_started_at"] == "2026-11-11T15:00:00Z"
    assert wrapping["wrapping_up_at"] == "2026-11-11T15:04:00Z"

    left = move_to(client, as_user, meeting["id"], "ids")
    assert left["wrapping_up_at"] is None
    response = client.put(f"{url}/ratings/me", json={"rating": 7}, headers=as_user("u3"))
    assert response.json()["error"]["code"] == "not_in_conclude"


@pytest.mark.parametrize(
    ("method", "suffix", "body"),
    [
        ("post", "/attendees", None),
        ("patch", "", {"section": "ids"}),
        ("put", "/ratings/me", {"rating": 5}),
        ("post", "/end", None),
        ("post", "/wrap-up", None),
        ("delete", "/wrap-up", None),
    ],
)
def test_ended_meeting_refuses_changes(
    client: TestClient, as_user: AsUser, method: str, suffix: str, body: dict[str, Any] | None
) -> None:
    meeting = start(client, as_user)
    client.post(f"{MEETINGS}/{meeting['id']}/end", headers=as_user("u3"))
    response = client.request(
        method, f"{MEETINGS}/{meeting['id']}{suffix}", json=body, headers=as_user("u3")
    )
    assert response.status_code == 409
    assert response.json()["error"]["code"] == "meeting_ended"


def test_seeded_meeting_summaries(client: TestClient, as_user: AsUser) -> None:
    summary = client.get(f"{MEETINGS}/mt2/summary", headers=as_user("u5")).json()
    assert summary["scorecard_week"] == "2026-10-26"
    assert summary["rating"] == 8.3
    assert summary["issues_solved"] == [{"id": "i6", "title": "Payroll runs, week of Oct 26"}]
    assert [t["id"] for t in summary["todos_created"]] == ["t30"]
    statuses = {m["measurable_id"]: m["status"] for m in summary["measurables"]}
    assert statuses == {
        "m1": "off_track",
        "m2": "on_track",
        "m3": "on_track",
        "m4": "off_track",
        "m5": "on_track",
    }
    assert client.get(f"{MEETINGS}/mt1/summary", headers=as_user("u2")).json()["rating"] == 8.0
