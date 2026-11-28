from collections.abc import Collection, Iterable, Mapping
from dataclasses import dataclass
from datetime import date, datetime, timedelta
from decimal import Decimal
from typing import Literal

from app.rules.measurables import Goal, MeasurableStatus, measurable_status
from app.rules.rounding import round_half_up
from app.rules.weeks import last_closed_week, week_of

Section = Literal["scorecard", "ids", "conclude"]

# Brief 2.3: Scorecard 5 min, IDS 60 min, Conclude 10 min.
AGENDA: tuple[tuple[Section, int], ...] = (("scorecard", 5), ("ids", 60), ("conclude", 10))


def meeting_now(
    started_at: datetime,
    real_started_at: datetime | None,
    ended_at: datetime | None,
    real_now: datetime,
) -> datetime:
    """The meeting's own clock: it starts at `started_at` (APP_NOW when it began) and runs
    at real speed, so the section timer moves while business "now" stays fixed. It stops at
    `ended_at`. A meeting with no real start (the seeded, ended ones) reads its start time.
    """
    if ended_at is not None:
        return ended_at
    if real_started_at is None:
        return started_at
    return started_at + max(real_now - real_started_at, timedelta(0))


def meeting_rating(ratings: Collection[int]) -> Decimal | None:
    """Mean of submitted ratings to one decimal. Attendees who didn't rate aren't counted."""
    if not ratings:
        return None
    return round_half_up(Decimal(sum(ratings)) / Decimal(len(ratings)), places=1)


@dataclass(frozen=True)
class MeetingSummary:
    scorecard_week: date
    measurable_status: dict[str, MeasurableStatus]
    issues_solved: list[str]
    todos_created: list[str]
    attendee_ids: list[str]
    rating: Decimal | None


def summarize_meeting(
    started_at: datetime,
    goals: Mapping[str, Goal],
    scores: Mapping[str, Decimal],
    issues_solved: Iterable[str],
    todos_created: Iterable[str],
    attendee_ids: Iterable[str],
    ratings: Collection[int],
) -> MeetingSummary:
    """What the team reviewed and decided. `scores` are the team's scores for the reviewed week.

    The reviewed week is the last closed week at the meeting's start. It had closed by then,
    so a Measurable without a score is off track, as the team saw it.
    """
    reviewed = last_closed_week(started_at)
    current = week_of(started_at)
    return MeetingSummary(
        scorecard_week=reviewed,
        measurable_status={
            measurable_id: measurable_status(goal, scores.get(measurable_id), reviewed, current)
            for measurable_id, goal in goals.items()
        },
        issues_solved=sorted(issues_solved),
        todos_created=sorted(todos_created),
        attendee_ids=sorted(attendee_ids),
        rating=meeting_rating(ratings),
    )
