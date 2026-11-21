import json
from pathlib import Path

from fastapi.testclient import TestClient

from tests.api.conftest import AsUser

LEAD = "/teams/team_lead"
REPORT = Path(__file__).resolve().parents[3] / "rules_report.json"


def test_todos_flag_overdue(client: TestClient, as_user: AsUser) -> None:
    todos = client.get(f"{LEAD}/todos", headers=as_user("u5")).json()
    overdue = sorted(t["id"] for t in todos if t["overdue"])
    assert overdue == ["t12", "t31"]
    t30 = next(t for t in todos if t["id"] == "t30")
    assert t30["source_issue"] == {"id": "i6", "title": "Payroll runs, week of Oct 26"}


def test_completion_defaults_to_last_closed_week(client: TestClient, as_user: AsUser) -> None:
    headers = as_user("u5")
    assert client.get(f"{LEAD}/todos/completion", headers=headers).json() == {
        "week_start": "2026-11-02",
        "due": 10,
        "done": 9,
        "rate_percent": 90,
        "meets_target": True,
    }
    empty = client.get(
        f"{LEAD}/todos/completion", params={"week_start": "2026-10-19"}, headers=headers
    ).json()
    assert empty["rate_percent"] is None and empty["meets_target"] is None


def test_completion_by_week_matches_the_rules_report(client: TestClient, as_user: AsUser) -> None:
    weeks = client.get(f"{LEAD}/todos/completion/weeks", headers=as_user("u5")).json()
    report = json.loads(REPORT.read_text())["teams"]["team_lead"]["todo_completion"]
    assert [w["week_start"] for w in weeks] == list(report)
    for week in weeks:
        expected = report[week["week_start"]]
        if expected is None:
            assert (week["due"], week["rate_percent"], week["meets_target"]) == (0, None, None)
        else:
            assert {k: week[k] for k in expected} == expected


def test_completion_by_week_needs_team_access(client: TestClient, as_user: AsUser) -> None:
    response = client.get("/teams/team_sales/todos/completion/weeks", headers=as_user("u5"))
    assert response.status_code == 403


def test_mark_done_and_undo(client: TestClient, as_user: AsUser) -> None:
    headers = as_user("u2")
    done = client.patch(f"{LEAD}/todos/t31", json={"done": True}, headers=headers).json()
    assert done["done_at"] == "2026-11-11T15:00:00Z"
    assert done["overdue"] is False
    undone = client.patch(f"{LEAD}/todos/t31", json={"done": False}, headers=headers).json()
    assert undone["done_at"] is None and undone["overdue"] is True


def test_marking_done_again_keeps_the_original_time(client: TestClient, as_user: AsUser) -> None:
    # t28 was done just before its week closed; re-marking must not move it out.
    response = client.patch(f"{LEAD}/todos/t28", json={"done": True}, headers=as_user("u2"))
    assert response.json()["done_at"] == "2026-11-09T05:59:00Z"


def test_rocks_for_current_quarter(client: TestClient, as_user: AsUser) -> None:
    data = client.get(f"{LEAD}/rocks", headers=as_user("u5")).json()
    assert data["quarter"] == "2026-Q4"
    rocks = {r["id"]: r for r in data["rocks"]}
    assert set(rocks) == {"r1", "r2", "r3", "r4", "r5"}
    assert (rocks["r2"]["status"], rocks["r2"]["progress_percent"]) == ("off_track", 13)
    past_due = [m["id"] for m in rocks["r2"]["milestones"] if m["past_due"]]
    assert past_due == ["ms5"]
    assert not any(m["past_due"] for m in rocks["r1"]["milestones"])  # ms2 is due today
