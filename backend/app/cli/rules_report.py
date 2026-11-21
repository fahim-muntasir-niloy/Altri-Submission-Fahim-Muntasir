"""Print the rules report (format in docs/project_rules.md) for APP_NOW.

    python -m app.cli.rules_report > rules_report.json           # fresh seed (graded)
    python -m app.cli.rules_report --current-data               # data as it is now

Every value comes from the functions in app/rules, the same ones the API uses.
"""

import argparse
import json
from collections import defaultdict
from collections.abc import Sequence
from datetime import UTC, date, datetime
from typing import Any

from sqlalchemy import Connection, Row, create_engine, select

from app import models
from app.cli import seed
from app.core import clock
from app.core.config import get_settings
from app.rules.issues import IssueFacts, unsolved_in_order
from app.rules.measurables import Goal, measurable_status
from app.rules.meetings import summarize_meeting
from app.rules.rocks import MilestoneFacts, rock_progress, rock_status
from app.rules.todos import Completion, TodoFacts, completion_for_week, is_overdue
from app.rules.weeks import last_closed_week, local_date, quarter_of, week_of, weeks_ending

Json = dict[str, Any]


def _rows(conn: Connection, model: type[models.Base]) -> Sequence[Row[Any]]:
    return conn.execute(select(model.__table__)).all()


def _iso_utc(instant: datetime) -> str:
    return instant.astimezone(UTC).isoformat().replace("+00:00", "Z")


def _goal(row: Row[Any]) -> Goal:
    return Goal(type=row.goal_type, value=row.goal_value, min=row.goal_min, max=row.goal_max)


def _completion(completion: Completion | None) -> Json | None:
    if completion is None:
        return None
    return {
        "due": completion.due,
        "done": completion.done,
        "rate_percent": completion.rate_percent,
        "meets_target": completion.meets_target,
    }


class _Data:
    """All rows, loaded once and grouped by team."""

    def __init__(self, conn: Connection) -> None:
        self.team_ids = sorted(row.id for row in _rows(conn, models.Team))
        self.measurables = _by_team(_rows(conn, models.Measurable))
        self.scores = {(s.measurable_id, s.week_start): s.value for s in _rows(conn, models.Score)}
        self.rocks = _by_team(_rows(conn, models.Rock))
        self.milestones: dict[str, list[MilestoneFacts]] = defaultdict(list)
        for m in _rows(conn, models.Milestone):
            self.milestones[m.rock_id].append(MilestoneFacts(due_date=m.due_date, done=m.done))
        self.issues = _by_team(_rows(conn, models.Issue))
        self.todos = _by_team(_rows(conn, models.Todo))
        self.meetings = _by_team(_rows(conn, models.Meeting))
        self.attendees: dict[str, list[str]] = defaultdict(list)
        for a in _rows(conn, models.MeetingAttendee):
            self.attendees[a.meeting_id].append(a.user_id)
        self.ratings: dict[str, list[int]] = defaultdict(list)
        for r in _rows(conn, models.MeetingRating):
            self.ratings[r.meeting_id].append(r.rating)


def _by_team(rows: Sequence[Row[Any]]) -> dict[str, list[Row[Any]]]:
    grouped: dict[str, list[Row[Any]]] = defaultdict(list)
    for row in rows:
        grouped[row.team_id].append(row)
    return grouped


def _statuses_for_week(data: _Data, team_id: str, week: date, current_week: date) -> Json:
    return {
        m.id: measurable_status(_goal(m), data.scores.get((m.id, week)), week, current_week)
        for m in data.measurables[team_id]
    }


def _team_report(data: _Data, team_id: str, now: datetime) -> Json:
    today = local_date(now)
    current_week = week_of(now)
    window = weeks_ending(current_week)
    todos = [TodoFacts(t.id, t.due_date, t.done_at) for t in data.todos[team_id]]
    issues = [IssueFacts(i.id, i.priority, i.created_at, i.solved_at) for i in data.issues[team_id]]

    measurable_statuses: dict[str, Json] = {m.id: {} for m in data.measurables[team_id]}
    for week in window:
        for measurable_id, status in _statuses_for_week(data, team_id, week, current_week).items():
            measurable_statuses[measurable_id][week.isoformat()] = status

    rocks: Json = {}
    for rock in data.rocks[team_id]:
        if rock.quarter != quarter_of(today):
            continue
        milestones = data.milestones[rock.id]
        rocks[rock.id] = {
            "status": rock_status(rock.status, milestones, today),
            "progress_percent": rock_progress(rock.status, milestones),
        }

    meetings: Json = {}
    goals = {m.id: _goal(m) for m in data.measurables[team_id]}
    for meeting in data.meetings[team_id]:
        if meeting.ended_at is None:
            continue
        reviewed = last_closed_week(meeting.started_at)
        summary = summarize_meeting(
            started_at=meeting.started_at,
            goals=goals,
            scores={m: data.scores[(m, reviewed)] for m in goals if (m, reviewed) in data.scores},
            issues_solved=[
                i.id for i in data.issues[team_id] if i.solved_in_meeting_id == meeting.id
            ],
            todos_created=[
                t.id for t in data.todos[team_id] if t.created_in_meeting_id == meeting.id
            ],
            attendee_ids=data.attendees[meeting.id],
            ratings=data.ratings[meeting.id],
        )
        meetings[meeting.id] = {
            "scorecard_week": summary.scorecard_week.isoformat(),
            "measurable_status": summary.measurable_status,
            "issues_solved": summary.issues_solved,
            "todos_created": summary.todos_created,
            "attendee_ids": summary.attendee_ids,
            "rating": float(summary.rating) if summary.rating is not None else None,
        }

    return {
        "measurable_status": measurable_statuses,
        "todo_completion": {
            week.isoformat(): _completion(completion_for_week(todos, week)) for week in window
        },
        "overdue_todos": sorted(t.id for t in todos if is_overdue(t, today)),
        "rocks": rocks,
        "issue_order": [i.id for i in unsolved_in_order(issues)],
        "meetings": meetings,
    }


def build_report(conn: Connection, now: datetime) -> Json:
    data = _Data(conn)
    return {
        "now": _iso_utc(now),
        "teams": {team_id: _team_report(data, team_id, now) for team_id in data.team_ids},
    }


def report_on_fresh_seed(conn: Connection, now: datetime) -> Json:
    """The brief grades the report on a freshly seeded database. Reseed inside a savepoint,
    report, and roll back, so this is true even after people have used the app, and their
    data is left as it was.
    """
    savepoint = conn.begin_nested()
    try:
        seed.reset(conn)
        seed.load(conn, seed.read_seed())
        return build_report(conn, now)
    finally:
        savepoint.rollback()


def main() -> None:
    parser = argparse.ArgumentParser(description="Print the rules report as JSON.")
    parser.add_argument(
        "--current-data",
        action="store_true",
        help="report on the data as it is now, instead of a fresh seed",
    )
    args = parser.parse_args()

    engine = create_engine(get_settings().sqlalchemy_url)
    with engine.connect() as conn:
        now = clock.now()
        report = build_report(conn, now) if args.current_data else report_on_fresh_seed(conn, now)
    # sort_keys only reorders object keys; lists such as issue_order keep rule order.
    print(json.dumps(report, indent=2, sort_keys=True))


if __name__ == "__main__":
    main()
