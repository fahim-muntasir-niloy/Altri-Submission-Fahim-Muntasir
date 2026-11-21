"""The report on fresh seed data. Hand-checked values cover the seed's deliberate edge cases."""

import json
from datetime import UTC, datetime
from pathlib import Path
from typing import Any

from sqlalchemy import Connection, text

from app.cli.rules_report import build_report, report_on_fresh_seed

SEED_NOW = datetime(2026, 11, 11, 15, tzinfo=UTC)
COMMITTED_REPORT = Path(__file__).resolve().parents[3] / "rules_report.json"


def lead(report: dict[str, Any]) -> dict[str, Any]:
    return report["teams"]["team_lead"]


def test_matches_committed_rules_report(seeded: Connection) -> None:
    # Regenerate with `python -m app.cli.rules_report > rules_report.json` when a rule changes.
    assert build_report(seeded, SEED_NOW) == json.loads(COMMITTED_REPORT.read_text())


def test_shape_covers_every_team_and_13_weeks(seeded: Connection) -> None:
    report = build_report(seeded, SEED_NOW)
    assert report["now"] == "2026-11-11T15:00:00Z"
    assert set(report["teams"]) == {"team_lead", "team_sales", "team_ops"}
    for team in report["teams"].values():
        assert len(team["todo_completion"]) == 13
        for weeks in team["measurable_status"].values():
            assert list(weeks)[0] == "2026-08-17" and list(weeks)[-1] == "2026-11-09"


def test_todo_completion_edge_cases(seeded: Connection) -> None:
    completion = lead(build_report(seeded, SEED_NOW))["todo_completion"]
    # t28 done Sun 23:59 CST counts, t29 done Mon 00:01 doesn't: exactly 90%.
    assert completion["2026-11-02"] == {
        "due": 10,
        "done": 9,
        "rate_percent": 90,
        "meets_target": True,
    }
    # t11 done Sun Nov 1 23:30 CST (just after DST ended) counts; t12 never done.
    assert completion["2026-10-26"]["done"] == 2
    assert completion["2026-10-19"] is None


def test_overdue_rocks_issues_and_meetings(seeded: Connection) -> None:
    team = lead(build_report(seeded, SEED_NOW))
    assert team["overdue_todos"] == ["t12", "t31"]  # t30 is due today
    assert team["rocks"]["r1"] == {"status": "on_track", "progress_percent": 33}  # ms2 due today
    assert team["rocks"]["r2"] == {"status": "off_track", "progress_percent": 13}  # 1/8
    assert team["rocks"]["r3"] == {"status": "complete", "progress_percent": 100}
    assert team["issue_order"] == ["i2", "i1", "i5", "i3", "i4"]
    assert team["meetings"]["mt2"]["rating"] == 8.3
    assert team["meetings"]["mt2"]["scorecard_week"] == "2026-10-26"
    assert team["meetings"]["mt1"]["issues_solved"] == ["i7"]
    assert team["meetings"]["mt1"]["todos_created"] == ["t20"]


def test_a_later_now_shifts_the_window_and_closes_the_current_week(seeded: Connection) -> None:
    later = datetime(2026, 11, 18, 15, tzinfo=UTC)
    team = lead(build_report(seeded, later))
    assert list(team["todo_completion"])[-1] == "2026-11-16"
    assert "2026-08-17" not in team["todo_completion"]
    # Nov 9 is now closed: missing scores turn off track, new week has none yet.
    assert team["measurable_status"]["m1"]["2026-11-09"] == "off_track"
    assert team["measurable_status"]["m1"]["2026-11-16"] == "pending"
    assert team["todo_completion"]["2026-11-16"] is None
    assert team["overdue_todos"] == ["t12", "t30", "t31", "t32"]


def test_fresh_seed_report_ignores_and_keeps_current_data(seeded: Connection) -> None:
    seeded.execute(text("UPDATE issue SET priority = 1 WHERE id = 'i2'"))
    report = report_on_fresh_seed(seeded, SEED_NOW)
    assert report == json.loads(COMMITTED_REPORT.read_text())
    # The change made before the report is still there afterwards.
    assert seeded.execute(text("SELECT priority FROM issue WHERE id = 'i2'")).scalar_one() == 1
