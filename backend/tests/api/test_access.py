"""Brief: a Team Member reading another team's data is refused; an Observer write is refused."""

import pytest
from fastapi.testclient import TestClient

from tests.api.conftest import AsUser

TEAM_READS = ["", "/members", "/scorecard", "/issues", "/todos", "/todos/completion", "/rocks"]


@pytest.mark.parametrize("path", TEAM_READS)
def test_team_member_cannot_read_another_team(
    client: TestClient, as_user: AsUser, path: str
) -> None:
    # u6 is only on Sales.
    response = client.get(f"/teams/team_lead{path}", headers=as_user("u6"))
    assert response.status_code == 403
    assert response.json()["error"]["code"] == "forbidden"


def test_unknown_team_looks_the_same_as_a_forbidden_one(
    client: TestClient, as_user: AsUser
) -> None:
    response = client.get("/teams/team_nope/issues", headers=as_user("u6"))
    assert response.status_code == 403


def test_admin_reads_any_team_and_gets_404_for_unknown(client: TestClient, as_user: AsUser) -> None:
    assert client.get("/teams/team_ops/issues", headers=as_user("u1")).status_code == 200
    assert client.get("/teams/team_nope/issues", headers=as_user("u1")).status_code == 404


def test_guessed_id_from_another_team_is_not_found(client: TestClient, as_user: AsUser) -> None:
    # u2 is on Lead and Sales; i8 belongs to Sales, so it doesn't exist under Lead.
    headers = as_user("u2")
    response = client.patch("/teams/team_lead/issues/i8", json={"priority": 1}, headers=headers)
    assert response.status_code == 404
    response = client.patch("/teams/team_lead/todos/t40", json={"done": True}, headers=headers)
    assert response.status_code == 404


def test_observer_can_read(client: TestClient, as_user: AsUser) -> None:
    assert client.get("/teams/team_lead/scorecard", headers=as_user("u5")).status_code == 200


@pytest.mark.parametrize(
    ("method", "path", "body"),
    [
        ("put", "/measurables/m1/scores/2026-11-02", {"value": 5}),
        ("delete", "/measurables/m1/scores/2026-11-02", None),
        ("post", "/measurables/m5/weeks/2026-09-07/issue", None),
        ("post", "/issues", {"title": "x"}),
        ("patch", "/issues/i1", {"priority": 1}),
        ("post", "/issues/i1/solve", {"resolution_note": "x"}),
        ("post", "/issues/i1/todos", {"title": "x", "owner_id": "u2"}),
        ("patch", "/todos/t12", {"done": True}),
    ],
)
def test_observer_writes_are_refused(
    client: TestClient, as_user: AsUser, method: str, path: str, body: dict[str, object] | None
) -> None:
    response = client.request(method, f"/teams/team_lead{path}", json=body, headers=as_user("u5"))
    assert response.status_code == 403
    assert response.json()["error"]["message"] == "Observers can't change data"
