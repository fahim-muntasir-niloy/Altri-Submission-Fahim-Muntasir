from datetime import UTC, datetime, timedelta

from app.rules.meetings import meeting_now

APP_NOW = datetime(2026, 11, 11, 15, 0, tzinfo=UTC)
REAL_START = datetime(2030, 3, 4, 12, 0, tzinfo=UTC)


def test_runs_from_app_now_at_real_speed() -> None:
    real = REAL_START + timedelta(minutes=6, seconds=30)
    assert meeting_now(APP_NOW, REAL_START, None, real) == APP_NOW + timedelta(
        minutes=6, seconds=30
    )


def test_stops_at_end() -> None:
    ended = APP_NOW + timedelta(minutes=70)
    real = REAL_START + timedelta(days=3)
    assert meeting_now(APP_NOW, REAL_START, ended, real) == ended


def test_never_runs_backwards_if_the_system_clock_steps_back() -> None:
    assert meeting_now(APP_NOW, REAL_START, None, REAL_START - timedelta(seconds=5)) == APP_NOW


def test_meeting_without_a_real_start_reads_its_start() -> None:
    assert meeting_now(APP_NOW, None, None, REAL_START) == APP_NOW
