from datetime import date

from app.rules.rocks import RockStatus
from app.schemas.common import ResponseModel
from app.schemas.users import UserRef


class MilestoneOut(ResponseModel):
    id: str
    title: str
    due_date: date
    done: bool
    past_due: bool


class RockOut(ResponseModel):
    id: str
    title: str
    owner: UserRef
    status: RockStatus
    progress_percent: int
    milestones: list[MilestoneOut]


class RocksOut(ResponseModel):
    quarter: str
    rocks: list[RockOut]
