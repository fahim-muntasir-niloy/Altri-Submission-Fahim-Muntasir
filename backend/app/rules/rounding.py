"""Half-up rounding (12.5% -> 13%, 8.25 -> 8.3). Python's round() is half-even, so never use it."""

from decimal import ROUND_HALF_UP, Decimal


def round_half_up(value: Decimal, places: int = 0) -> Decimal:
    return value.quantize(Decimal(1).scaleb(-places), rounding=ROUND_HALF_UP)


def whole_percent(part: int, whole: int) -> int:
    # Integer inputs keep the division exact for any ratio that ends in .5.
    return int(round_half_up(Decimal(part * 100) / Decimal(whole)))
