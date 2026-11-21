from decimal import Decimal

from app.rules.rounding import round_half_up, whole_percent


def test_half_rounds_up_not_to_even() -> None:
    assert whole_percent(1, 8) == 13  # 12.5%
    assert whole_percent(5, 8) == 63  # 62.5%; round() would give 62
    assert round_half_up(Decimal("8.25"), places=1) == Decimal("8.3")
    assert round_half_up(Decimal("8.35"), places=1) == Decimal("8.4")


def test_below_half_rounds_down() -> None:
    assert whole_percent(2, 3) == 67
    assert whole_percent(1, 3) == 33
    assert round_half_up(Decimal("8.249"), places=1) == Decimal("8.2")
