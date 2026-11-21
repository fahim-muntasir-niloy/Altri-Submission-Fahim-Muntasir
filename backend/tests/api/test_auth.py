from fastapi.testclient import TestClient

from tests.api.conftest import AsUser


def test_login_and_me_lists_own_teams(client: TestClient, as_user: AsUser) -> None:
    me = client.get("/me", headers=as_user("u2")).json()
    assert me["user"] == {"id": "u2", "name": "Blake Brooks", "role": "team_member"}
    assert [t["id"] for t in me["teams"]] == ["team_lead", "team_sales"]


def test_admin_sees_every_team(client: TestClient, as_user: AsUser) -> None:
    teams = client.get("/me", headers=as_user("u1")).json()["teams"]
    assert {t["id"] for t in teams} == {"team_lead", "team_sales", "team_ops"}


def test_unknown_user_cannot_sign_in(client: TestClient) -> None:
    response = client.post("/auth/login", json={"user_id": "u99"})
    assert response.status_code == 404
    assert response.json()["error"]["code"] == "not_found"


def test_missing_or_forged_token_is_401(client: TestClient, as_user: AsUser) -> None:
    assert client.get("/me").status_code == 401
    forged = as_user("u2")["Authorization"].replace("u2.", "u1.")
    response = client.get("/me", headers={"Authorization": forged})
    assert response.status_code == 401
    assert response.json() == {"error": {"code": "not_authenticated", "message": "Sign in first"}}
