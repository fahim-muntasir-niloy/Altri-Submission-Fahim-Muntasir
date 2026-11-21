from fastapi.testclient import TestClient

from tests.api.conftest import AsUser

ISSUES = "/teams/team_lead/issues"


def test_unsolved_in_issue_order_and_solved_separately(client: TestClient, as_user: AsUser) -> None:
    headers = as_user("u5")  # Observers can read
    unsolved = client.get(ISSUES, headers=headers).json()
    assert [i["id"] for i in unsolved] == ["i2", "i1", "i5", "i3", "i4"]
    solved = client.get(ISSUES, params={"status": "solved"}, headers=headers).json()
    assert [i["id"] for i in solved] == ["i6", "i7"]
    assert solved[0]["resolution_note"] == "Bank holiday moved the run; added a reminder."


def test_create_issue_owned_by_creator(client: TestClient, as_user: AsUser) -> None:
    response = client.post(
        ISSUES, json={"title": "  Slow onboarding  ", "priority": 3}, headers=as_user("u4")
    )
    assert response.status_code == 201
    issue = response.json()
    assert issue["title"] == "Slow onboarding"
    assert issue["owner"]["id"] == "u4"
    assert issue["created_at"] == "2026-11-11T15:00:00Z"
    assert issue["id"].startswith("i_")


def test_create_issue_validation(client: TestClient, as_user: AsUser) -> None:
    headers = as_user("u4")
    for body in ({"title": "   "}, {"title": "x", "priority": 6}, {"title": "x", "owner_id": "u1"}):
        response = client.post(ISSUES, json=body, headers=headers)
        assert response.status_code == 422, body
        assert response.json()["error"]["code"] == "validation_error"


def test_set_and_clear_priority(client: TestClient, as_user: AsUser) -> None:
    headers = as_user("u2")
    assert (
        client.patch(f"{ISSUES}/i4", json={"priority": 5}, headers=headers).json()["priority"] == 5
    )
    order = [i["id"] for i in client.get(ISSUES, headers=headers).json()]
    assert order[:3] == ["i4", "i2", "i1"]  # all priority 5; i4 (Sep 1) is the oldest
    assert client.patch(f"{ISSUES}/i4", json={"priority": None}, headers=headers).status_code == 200
    assert client.patch(f"{ISSUES}/i4", json={}, headers=headers).status_code == 422


def test_solve_needs_a_note_and_only_once(client: TestClient, as_user: AsUser) -> None:
    headers = as_user("u2")
    assert (
        client.post(
            f"{ISSUES}/i1/solve", json={"resolution_note": " "}, headers=headers
        ).status_code
        == 422
    )
    solved = client.post(
        f"{ISSUES}/i1/solve", json={"resolution_note": "Hired a recruiter"}, headers=headers
    )
    assert solved.status_code == 200
    assert solved.json()["solved_at"] == "2026-11-11T15:00:00Z"
    again = client.post(f"{ISSUES}/i1/solve", json={"resolution_note": "x"}, headers=headers)
    assert again.status_code == 409
    assert again.json()["error"]["code"] == "already_solved"


def test_add_todo_due_in_seven_days_linked_to_issue(client: TestClient, as_user: AsUser) -> None:
    response = client.post(
        f"{ISSUES}/i1/todos",
        json={"title": "Call recruiter", "owner_id": "u3"},
        headers=as_user("u2"),
    )
    assert response.status_code == 201
    todo = response.json()
    assert todo["due_date"] == "2026-11-18"
    assert todo["source_issue"] == {"id": "i1", "title": "Hiring pipeline is slow"}
    assert todo["owner"]["id"] == "u3"


def test_todo_owner_must_be_admin_or_team_member_of_the_team(
    client: TestClient, as_user: AsUser
) -> None:
    headers = as_user("u2")
    for owner in ("u5", "u6", "u99"):  # Observer on Lead; not on Lead; unknown
        response = client.post(
            f"{ISSUES}/i1/todos", json={"title": "x", "owner_id": owner}, headers=headers
        )
        assert response.status_code == 422, owner
