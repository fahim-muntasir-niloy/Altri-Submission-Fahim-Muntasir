from datetime import UTC, date, datetime
from decimal import Decimal

from app.rules.measurables import Goal
from app.rules.meetings import AGENDA, MeetingSummary, summarize_meeting

AT_LEAST_10 = Goal("at_least", value=Decimal(10))


def summary_at(started_at: datetime, scores: dict[str, Decimal]) -> MeetingSummary:
    return summarize_meeting(
        started_at=started_at,
        goals={"m1": AT_LEAST_10, "m2": AT_LEAST_10},
        scores=scores,
        issues_solved=["i9", "i10"],
        todos_created=[],
        attendee_ids=["u3", "u1"],
        ratings=[],
    )


def test_reviews_last_closed_week_and_missing_score_is_off_track_not_pending() -> None:
    summary = summary_at(datetime(2026, 11, 4, 15, tzinfo=UTC), {"m1": Decimal(10)})
    assert summary.scorecard_week == date(2026, 10, 26)
    assert summary.measurable_status == {"m1": "on_track", "m2": "off_track"}


def test_meeting_at_monday_midnight_local_reviews_the_week_just_ended() -> None:
    # Mon Nov 9 00:00 CST = 06:00 UTC: week of Nov 2 has just closed.
    summary = summary_at(datetime(2026, 11, 9, 6, tzinfo=UTC), {})
    assert summary.scorecard_week == date(2026, 11, 2)
    # One second earlier it was still Sunday, so the week before is reviewed.
    earlier = summary_at(datetime(2026, 11, 9, 5, 59, 59, tzinfo=UTC), {})
    assert earlier.scorecard_week == date(2026, 10, 26)


def test_ids_sorted_as_strings_and_no_ratings_is_null() -> None:
    summary = summary_at(datetime(2026, 11, 4, 15, tzinfo=UTC), {})
    assert summary.issues_solved == ["i10", "i9"]
    assert summary.attendee_ids == ["u1", "u3"]
    assert summary.rating is None


def test_agenda_is_scorecard_ids_conclude() -> None:
    assert AGENDA == (("scorecard", 5), ("ids", 60), ("conclude", 10))
