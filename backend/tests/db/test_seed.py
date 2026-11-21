from datetime import UTC, datetime

import pytest
from sqlalchemy import Connection, text
from sqlalchemy.exc import IntegrityError

from app.cli import seed
from app.cli.rules_report import build_report


def _count(conn: Connection, table: str) -> int:
    return conn.execute(text(f"SELECT count(*) FROM {table}")).scalar_one()


def test_seed_loads_every_record(seeded: Connection) -> None:
    data = seed.read_seed()
    assert _count(seeded, "app_user") == len(data.users)
    assert _count(seeded, "team") == len(data.teams)
    assert _count(seeded, "membership") == len(data.memberships)
    assert _count(seeded, "measurable") == len(data.measurables)
    assert _count(seeded, "score") == len(data.scores)
    assert _count(seeded, "rock") == len(data.rocks)
    assert _count(seeded, "milestone") == len(data.milestones)
    assert _count(seeded, "issue") == len(data.issues)
    assert _count(seeded, "todo") == len(data.todos)
    assert _count(seeded, "meeting") == len(data.meetings)
    assert _count(seeded, "meeting_attendee") == sum(len(m.attendee_ids) for m in data.meetings)
    assert _count(seeded, "meeting_rating") == sum(len(m.ratings) for m in data.meetings)
    assert _count(seeded, "meeting_summary") == len(data.meetings)


def test_rerun_inserts_nothing_and_keeps_user_changes(seeded: Connection) -> None:
    seeded.execute(text("UPDATE issue SET priority = 1 WHERE id = 'i1'"))
    inserted = seed.load(seeded, seed.read_seed())
    assert set(inserted.values()) == {0}
    assert seeded.execute(text("SELECT priority FROM issue WHERE id = 'i1'")).scalar_one() == 1


def test_meeting_links_are_inferred_from_the_meeting_window(seeded: Connection) -> None:
    solved = dict(seeded.execute(text("SELECT id, solved_in_meeting_id FROM issue")).all())
    created = dict(seeded.execute(text("SELECT id, created_in_meeting_id FROM todo")).all())
    assert solved["i7"] == "mt1" and solved["i6"] == "mt2"
    assert created["t20"] == "mt1" and created["t30"] == "mt2"
    assert solved["i1"] is None and created["t12"] is None


def _rejects(conn: Connection, sql: str) -> None:
    with pytest.raises(IntegrityError), conn.begin_nested():
        conn.execute(text(sql))


_NEW_ISSUE = (
    "INSERT INTO issue (team_id, title, owner_id, created_at, source_measurable_id,"
    " source_week_start) VALUES ('team_lead', 'Dup', 'u2', now(), 'm1', '2026-11-02')"
)


def test_second_unsolved_issue_for_same_measurable_week_is_rejected(seeded: Connection) -> None:
    # i5 is the seeded unsolved Issue for m1, week of Nov 2.
    _rejects(seeded, _NEW_ISSUE)


def test_new_issue_allowed_once_the_existing_one_is_solved(seeded: Connection) -> None:
    seeded.execute(
        text("UPDATE issue SET solved_at = now(), resolution_note = 'done' WHERE id = 'i5'")
    )
    new_id = seeded.execute(text(_NEW_ISSUE + " RETURNING id")).scalar_one()
    assert new_id.startswith("i_")


@pytest.mark.parametrize(
    ("case", "sql"),
    [
        (
            "second active meeting for a team",
            "INSERT INTO meeting (team_id, facilitator_id, started_at, section, section_started_at)"
            " VALUES ('team_lead', 'u2', now(), 'scorecard', now()),"
            " ('team_lead', 'u3', now(), 'scorecard', now())",
        ),
        (
            "active meeting without a section",
            "INSERT INTO meeting (team_id, facilitator_id, started_at)"
            " VALUES ('team_sales', 'u6', now())",
        ),
        ("rating above 10", "UPDATE meeting_rating SET rating = 11 WHERE meeting_id = 'mt1'"),
        ("rating below 1", "UPDATE meeting_rating SET rating = 0 WHERE meeting_id = 'mt1'"),
        (
            "rating by a non-attendee",
            "INSERT INTO meeting_rating (meeting_id, user_id, rating) VALUES ('mt1', 'u6', 5)",
        ),
        ("priority above 5", "UPDATE issue SET priority = 6 WHERE id = 'i1'"),
        ("solved without a note", "UPDATE issue SET solved_at = now() WHERE id = 'i1'"),
        ("blank title", "UPDATE todo SET title = '   ' WHERE id = 't12'"),
        (
            "score week not a Monday",
            "INSERT INTO score (measurable_id, week_start, value) VALUES ('m1', '2026-11-10', 1)",
        ),
        (
            "Issue sourced from another team's Measurable",
            "INSERT INTO issue (team_id, title, owner_id, created_at, source_measurable_id,"
            " source_week_start) VALUES ('team_sales', 'x', 'u6', now(), 'm1', '2026-11-02')",
        ),
        (
            "To-Do linked to another team's Issue",
            "INSERT INTO todo (team_id, title, owner_id, due_date, created_at, source_issue_id)"
            " VALUES ('team_sales', 'x', 'u6', '2026-11-20', now(), 'i1')",
        ),
        (
            "between goal without max",
            "UPDATE measurable SET goal_max = NULL WHERE id = 'm3'",
        ),
    ],
)
def test_database_rejects_invalid_rows(seeded: Connection, case: str, sql: str) -> None:
    _rejects(seeded, sql)


def test_seeded_meeting_snapshots_match_the_rules_report(seeded: Connection) -> None:
    report = build_report(seeded, datetime(2026, 11, 11, 15, tzinfo=UTC))["teams"]["team_lead"]
    rows = seeded.execute(text("SELECT * FROM meeting_summary ORDER BY meeting_id")).mappings()
    for row in rows:
        expected = report["meetings"][row["meeting_id"]]
        assert row["scorecard_week"].isoformat() == expected["scorecard_week"]
        assert row["measurable_status"] == expected["measurable_status"]
        assert row["issues_solved"] == expected["issues_solved"]
        assert row["todos_created"] == expected["todos_created"]
        assert row["attendee_ids"] == expected["attendee_ids"]
        assert float(row["rating"]) == expected["rating"]
