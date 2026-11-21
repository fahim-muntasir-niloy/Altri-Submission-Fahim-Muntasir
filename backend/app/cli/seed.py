"""Load seed/seed.json into the database.

python -m app.cli.seed            insert missing seed rows, keep everything else (safe to rerun)
python -m app.cli.seed --reset    empty our tables first: the fresh state the rules report uses
"""

import argparse
import json
from dataclasses import asdict
from datetime import date, datetime
from decimal import Decimal
from pathlib import Path
from typing import Any, Literal

from pydantic import AwareDatetime, BaseModel, ConfigDict, model_validator
from sqlalchemy import Connection, Table, create_engine, text
from sqlalchemy.dialects.postgresql import insert

from app import models
from app.core.config import get_settings
from app.models import Base
from app.rules.measurables import Goal
from app.rules.meetings import summarize_meeting
from app.rules.weeks import last_closed_week

DEFAULT_SEED_FILE = Path(__file__).resolve().parents[3] / "seed" / "seed.json"


class _Strict(BaseModel):
    # Unknown fields fail loudly so a changed seed format can't be half-loaded.
    model_config = ConfigDict(extra="forbid", frozen=True)


class SeedGoal(_Strict):
    type: Literal["at_least", "at_most", "exactly", "between"]
    value: Decimal | None = None
    min: Decimal | None = None
    max: Decimal | None = None

    @model_validator(mode="after")
    def _shape(self) -> SeedGoal:
        if self.type == "between":
            if self.min is None or self.max is None or self.value is not None:
                raise ValueError("between goals need min and max only")
        elif self.value is None or self.min is not None or self.max is not None:
            raise ValueError(f"{self.type} goals need value only")
        return self


class SeedCompany(_Strict):
    id: str
    name: str
    timezone: str


class SeedTeam(_Strict):
    id: str
    name: str


class SeedUser(_Strict):
    id: str
    name: str
    email: str
    role: Literal["admin", "team_member", "observer"]


class SeedMembership(_Strict):
    user_id: str
    team_id: str


class SeedMeasurable(_Strict):
    id: str
    team_id: str
    name: str
    owner_id: str
    unit: str
    goal: SeedGoal


class SeedScore(_Strict):
    measurable_id: str
    week_start: date
    value: Decimal


class SeedRock(_Strict):
    id: str
    team_id: str
    title: str
    owner_id: str
    quarter: str
    status: Literal["on_track", "off_track", "complete"]


class SeedMilestone(_Strict):
    id: str
    rock_id: str
    title: str
    due_date: date
    done: bool


class SeedSource(_Strict):
    measurable_id: str
    week_start: date


class SeedIssue(_Strict):
    id: str
    team_id: str
    title: str
    owner_id: str
    priority: int | None
    created_at: AwareDatetime
    solved_at: AwareDatetime | None
    resolution_note: str | None
    source: SeedSource | None


class SeedTodo(_Strict):
    id: str
    team_id: str
    title: str
    owner_id: str
    due_date: date
    done_at: AwareDatetime | None
    source_issue_id: str | None
    created_at: AwareDatetime


class SeedRating(_Strict):
    user_id: str
    rating: int


class SeedMeeting(_Strict):
    id: str
    team_id: str
    facilitator_id: str
    started_at: AwareDatetime
    ended_at: AwareDatetime
    attendee_ids: list[str]
    ratings: list[SeedRating]


class SeedData(_Strict):
    meta: dict[str, Any]
    company: SeedCompany
    teams: list[SeedTeam]
    users: list[SeedUser]
    memberships: list[SeedMembership]
    measurables: list[SeedMeasurable]
    scores: list[SeedScore]
    rocks: list[SeedRock]
    milestones: list[SeedMilestone]
    issues: list[SeedIssue]
    todos: list[SeedTodo]
    meetings: list[SeedMeeting]


def read_seed(path: Path = DEFAULT_SEED_FILE) -> SeedData:
    # parse_float=Decimal keeps goals and scores exact (3.0, 2.5) for boundary checks.
    raw = json.loads(path.read_text(), parse_float=Decimal)
    return SeedData.model_validate(raw)


def _meeting_during(meetings: list[SeedMeeting], team_id: str, at: datetime | None) -> str | None:
    """The seed has no meeting links, so infer them: the team's meeting running at that time."""
    if at is None:
        return None
    for meeting in meetings:
        if meeting.team_id == team_id and meeting.started_at <= at <= meeting.ended_at:
            return meeting.id
    return None


def _rows(seed: SeedData) -> dict[Table, list[dict[str, Any]]]:
    company_id = seed.company.id
    return {
        models.Company.__table__: [seed.company.model_dump()],
        models.Team.__table__: [{**t.model_dump(), "company_id": company_id} for t in seed.teams],
        models.User.__table__: [{**u.model_dump(), "company_id": company_id} for u in seed.users],
        models.Membership.__table__: [m.model_dump() for m in seed.memberships],
        models.Measurable.__table__: [
            {
                **m.model_dump(exclude={"goal"}),
                "goal_type": m.goal.type,
                "goal_value": m.goal.value,
                "goal_min": m.goal.min,
                "goal_max": m.goal.max,
            }
            for m in seed.measurables
        ],
        models.Score.__table__: [s.model_dump() for s in seed.scores],
        models.Rock.__table__: [r.model_dump() for r in seed.rocks],
        models.Milestone.__table__: [m.model_dump() for m in seed.milestones],
        models.Meeting.__table__: [
            m.model_dump(exclude={"attendee_ids", "ratings"}) for m in seed.meetings
        ],
        models.MeetingAttendee.__table__: [
            {"meeting_id": m.id, "user_id": user_id}
            for m in seed.meetings
            for user_id in m.attendee_ids
        ],
        models.MeetingRating.__table__: [
            {"meeting_id": m.id, **r.model_dump()} for m in seed.meetings for r in m.ratings
        ],
        models.Issue.__table__: [
            {
                **i.model_dump(exclude={"source"}),
                "source_measurable_id": i.source.measurable_id if i.source else None,
                "source_week_start": i.source.week_start if i.source else None,
                "solved_in_meeting_id": _meeting_during(seed.meetings, i.team_id, i.solved_at),
            }
            for i in seed.issues
        ],
        models.Todo.__table__: [
            {
                **t.model_dump(),
                "created_in_meeting_id": _meeting_during(seed.meetings, t.team_id, t.created_at),
            }
            for t in seed.todos
        ],
        models.MeetingSummarySnapshot.__table__: [_summary_row(seed, m) for m in seed.meetings],
    }


def _summary_row(seed: SeedData, meeting: SeedMeeting) -> dict[str, Any]:
    """The snapshot the meeting would have written when it ended, from the same rule."""
    reviewed = last_closed_week(meeting.started_at)
    measurables = [m for m in seed.measurables if m.team_id == meeting.team_id]
    scores = {s.measurable_id: s.value for s in seed.scores if s.week_start == reviewed}
    summary = summarize_meeting(
        started_at=meeting.started_at,
        goals={m.id: Goal(m.goal.type, m.goal.value, m.goal.min, m.goal.max) for m in measurables},
        scores=scores,
        issues_solved=[
            i.id
            for i in seed.issues
            if _meeting_during(seed.meetings, i.team_id, i.solved_at) == meeting.id
        ],
        todos_created=[
            t.id
            for t in seed.todos
            if _meeting_during(seed.meetings, t.team_id, t.created_at) == meeting.id
        ],
        attendee_ids=meeting.attendee_ids,
        ratings=[r.rating for r in meeting.ratings],
    )
    return {"meeting_id": meeting.id, **asdict(summary), "created_at": meeting.ended_at}


def reset(conn: Connection) -> None:
    # Only our tables: the database may be shared with other projects.
    names = ", ".join(f'"{table.name}"' for table in Base.metadata.sorted_tables)
    conn.execute(text(f"TRUNCATE {names} CASCADE"))


def load(conn: Connection, seed: SeedData) -> dict[str, int]:
    """Insert seed rows that aren't there yet. Returns rows inserted per table."""
    rows_by_table = _rows(seed)
    inserted: dict[str, int] = {}
    # sorted_tables orders parents before children so FKs resolve.
    for table in Base.metadata.sorted_tables:
        rows = rows_by_table.get(table, [])
        if not rows:
            inserted[table.name] = 0
            continue
        # rowcount is -1 for multi-row inserts, so count the returned keys instead.
        statement = (
            insert(table)
            .values(rows)
            .on_conflict_do_nothing()
            .returning(*table.primary_key.columns)
        )
        inserted[table.name] = len(conn.execute(statement).all())
    return inserted


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("--reset", action="store_true", help="empty our tables before loading")
    parser.add_argument("--file", type=Path, default=DEFAULT_SEED_FILE, help="seed JSON path")
    args = parser.parse_args()

    seed = read_seed(args.file)
    engine = create_engine(get_settings().sqlalchemy_url)
    with engine.begin() as conn:
        if args.reset:
            reset(conn)
        inserted = load(conn, seed)

    action = "Reset and seeded" if args.reset else "Seeded"
    print(f"{action}: " + ", ".join(f"{name} +{n}" for name, n in inserted.items()))


if __name__ == "__main__":
    main()
