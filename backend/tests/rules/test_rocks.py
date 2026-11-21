from datetime import date

from app.rules.rocks import MilestoneFacts, rock_progress, rock_status

TODAY = date(2026, 11, 11)


def milestone(due: date, done: bool = False) -> MilestoneFacts:
    return MilestoneFacts(due_date=due, done=done)


def test_milestone_due_today_is_not_past_due() -> None:
    assert rock_status("on_track", [milestone(TODAY)], TODAY) == "on_track"


def test_unfinished_milestone_due_yesterday_makes_rock_off_track() -> None:
    assert rock_status("on_track", [milestone(date(2026, 11, 10))], TODAY) == "off_track"


def test_finished_past_milestone_does_not_count() -> None:
    assert rock_status("on_track", [milestone(date(2026, 11, 1), done=True)], TODAY) == "on_track"


def test_recorded_off_track_stays_off_track() -> None:
    assert rock_status("off_track", [], TODAY) == "off_track"


def test_complete_wins_over_past_due_milestone() -> None:
    assert rock_status("complete", [milestone(date(2026, 11, 1))], TODAY) == "complete"


def test_no_milestones_uses_recorded_status() -> None:
    assert rock_status("on_track", [], TODAY) == "on_track"


def test_progress_is_done_over_total_rounded_half_up() -> None:
    milestones = [milestone(TODAY, done=True)] + [milestone(TODAY) for _ in range(7)]
    assert rock_progress("on_track", milestones) == 13  # 1/8 = 12.5%


def test_progress_without_milestones() -> None:
    assert rock_progress("on_track", []) == 0
    assert rock_progress("off_track", []) == 0
    assert rock_progress("complete", []) == 100
