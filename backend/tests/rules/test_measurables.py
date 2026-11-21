from datetime import date
from decimal import Decimal

import pytest

from app.rules.measurables import Goal, MeasurableStatus, measurable_status

CURRENT = date(2026, 11, 9)
CLOSED = date(2026, 11, 2)

AT_LEAST_10 = Goal("at_least", value=Decimal(10))
AT_MOST_3 = Goal("at_most", value=Decimal("3.0"))
EXACTLY_1 = Goal("exactly", value=Decimal(1))
BETWEEN_2_4 = Goal("between", min=Decimal(2), max=Decimal(4))


@pytest.mark.parametrize(
    ("goal", "score", "expected"),
    [
        (AT_LEAST_10, "10", "on_track"),  # boundary
        (AT_LEAST_10, "9.99", "off_track"),
        (AT_MOST_3, "3", "on_track"),  # boundary; 3 == 3.0
        (AT_MOST_3, "3.01", "off_track"),
        (EXACTLY_1, "1.0", "on_track"),
        (EXACTLY_1, "2", "off_track"),
        (EXACTLY_1, "0", "off_track"),
        (BETWEEN_2_4, "2", "on_track"),  # lower boundary
        (BETWEEN_2_4, "4", "on_track"),  # upper boundary
        (BETWEEN_2_4, "1.99", "off_track"),
        (BETWEEN_2_4, "4.01", "off_track"),
    ],
)
def test_score_against_goal(goal: Goal, score: str, expected: MeasurableStatus) -> None:
    assert measurable_status(goal, Decimal(score), CLOSED, CURRENT) == expected


def test_missing_score_in_closed_week_is_off_track() -> None:
    assert measurable_status(AT_LEAST_10, None, CLOSED, CURRENT) == "off_track"


def test_missing_score_in_current_week_is_pending() -> None:
    assert measurable_status(AT_LEAST_10, None, CURRENT, CURRENT) == "pending"


def test_current_week_with_a_score_gets_a_real_status() -> None:
    assert measurable_status(AT_LEAST_10, Decimal(3), CURRENT, CURRENT) == "off_track"


def test_incomplete_goal_is_an_error() -> None:
    with pytest.raises(ValueError):
        measurable_status(Goal("between", min=Decimal(1)), Decimal(1), CLOSED, CURRENT)
