from collections.abc import Collection
from decimal import Decimal

from app.rules.rounding import round_half_up


def meeting_rating(ratings: Collection[int]) -> Decimal | None:
    """Mean of submitted ratings to one decimal. Attendees who didn't rate aren't counted."""
    if not ratings:
        return None
    return round_half_up(Decimal(sum(ratings)) / Decimal(len(ratings)), places=1)
