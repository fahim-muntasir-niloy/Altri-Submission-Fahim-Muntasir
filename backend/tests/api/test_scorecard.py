from concurrent.futures import ThreadPoolExecutor

from fastapi.testclient import TestClient

from tests.api.conftest import AsUser

LEAD = "/teams/team_lead"


def test_scorecard_has_13_weeks_with_statuses(client: TestClient, as_user: AsUser) -> None:
    card = client.get(f"{LEAD}/scorecard", headers=as_user("u2")).json()
    assert card["current_week"] == "2026-11-09"
    assert card["last_closed_week"] == "2026-11-02"
    assert len(card["weeks"]) == 13
    m1 = next(m for m in card["measurables"] if m["id"] == "m1")
    assert m1["goal"] == {"type": "at_least", "value": 10.0, "min": None, "max": None}
    assert m1["cells"][-1] == {"week_start": "2026-11-09", "value": None, "status": "pending"}


def test_set_and_clear_a_score(client: TestClient, as_user: AsUser) -> None:
    headers = as_user("u2")
    url = f"{LEAD}/measurables/m3/scores/2026-11-09"
    cell = client.put(url, json={"value": 4}, headers=headers).json()
    assert cell == {"week_start": "2026-11-09", "value": 4.0, "status": "on_track"}  # boundary
    cell = client.put(url, json={"value": 4.5}, headers=headers).json()
    assert cell["status"] == "off_track"  # last save wins
    cell = client.delete(url, headers=headers).json()
    assert cell == {"week_start": "2026-11-09", "value": None, "status": "pending"}


def test_score_week_must_be_a_monday_in_the_window(client: TestClient, as_user: AsUser) -> None:
    headers = as_user("u2")
    for week in ("2026-11-10", "2026-11-16", "2026-08-10"):
        response = client.put(
            f"{LEAD}/measurables/m1/scores/{week}", json={"value": 1}, headers=headers
        )
        assert response.status_code == 422, week
        assert response.json()["error"]["code"] == "validation_error"


def test_score_rejects_non_numbers_and_unknown_fields(client: TestClient, as_user: AsUser) -> None:
    headers = as_user("u2")
    url = f"{LEAD}/measurables/m1/scores/2026-11-02"
    for body in ({"value": "lots"}, {"value": 1, "extra": True}, {}):
        assert client.put(url, json=body, headers=headers).status_code == 422


def test_make_it_an_issue_returns_the_existing_unsolved_issue(
    client: TestClient, as_user: AsUser
) -> None:
    # i5 is the seeded unsolved Issue for m1, week of Nov 2.
    response = client.post(f"{LEAD}/measurables/m1/weeks/2026-11-02/issue", headers=as_user("u3"))
    assert response.status_code == 200
    assert response.json()["id"] == "i5"


def test_make_it_an_issue_creates_one_titled_and_owned_by_the_clicker(
    client: TestClient, as_user: AsUser
) -> None:
    headers = as_user("u3")
    client.put(f"{LEAD}/measurables/m1/scores/2026-10-19", json={"value": 0}, headers=headers)
    response = client.post(f"{LEAD}/measurables/m1/weeks/2026-10-19/issue", headers=headers)
    assert response.status_code == 201
    issue = response.json()
    assert issue["title"] == "New deals closed, week of Oct 19"
    assert issue["owner"]["id"] == "u3"
    assert issue["source"] == {
        "measurable_id": "m1",
        "measurable_name": "New deals closed",
        "week_start": "2026-10-19",
    }


def test_make_it_an_issue_refuses_on_track_and_pending_cells(
    client: TestClient, as_user: AsUser
) -> None:
    headers = as_user("u3")
    for week in ("2026-10-19", "2026-11-09"):  # on track; current week without a score
        response = client.post(f"{LEAD}/measurables/m1/weeks/{week}/issue", headers=headers)
        assert response.status_code == 409
        assert response.json()["error"]["code"] == "not_off_track"


def test_concurrent_make_it_an_issue_returns_one_issue(client: TestClient, as_user: AsUser) -> None:
    """Brief: concurrent Make it an Issue requests return one Issue."""
    headers = as_user("u2")
    client.put(f"{LEAD}/measurables/m1/scores/2026-10-19", json={"value": 0}, headers=headers)
    url = f"{LEAD}/measurables/m1/weeks/2026-10-19/issue"

    with ThreadPoolExecutor(max_workers=10) as pool:
        responses = list(pool.map(lambda _: client.post(url, headers=headers), range(10)))

    assert sorted(r.status_code for r in responses) == [200] * 9 + [201]
    assert len({r.json()["id"] for r in responses}) == 1
    unsolved = client.get(f"{LEAD}/issues", headers=headers).json()
    assert (
        sum(1 for i in unsolved if i["source"] and i["source"]["week_start"] == "2026-10-19") == 1
    )
