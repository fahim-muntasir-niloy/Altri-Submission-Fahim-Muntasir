from collections.abc import Sequence
from dataclasses import dataclass
from datetime import date
from typing import Literal

from app.rules.rounding import whole_percent

RockStatus = Literal["on_track", "off_track", "complete"]


@dataclass(frozen=True)
class MilestoneFacts:
    due_date: date
    done: bool


def is_past_due(milestone: MilestoneFacts, today: date) -> bool:
    """Unfinished and due before today. A Milestone due today is not past due."""
    return not milestone.done and milestone.due_date < today


def rock_status(
    recorded: RockStatus, milestones: Sequence[MilestoneFacts], today: date
) -> RockStatus:
    """Complete wins; otherwise off track if recorded so or a Milestone is past due."""
    if recorded == "complete":
        return "complete"
    if recorded == "off_track" or any(is_past_due(m, today) for m in milestones):
        return "off_track"
    return "on_track"


def rock_progress(recorded: RockStatus, milestones: Sequence[MilestoneFacts]) -> int:
    if not milestones:
        return 100 if recorded == "complete" else 0
    return whole_percent(sum(1 for m in milestones if m.done), len(milestones))
