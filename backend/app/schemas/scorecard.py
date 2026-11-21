from datetime import date
from decimal import Decimal
from typing import Annotated

from pydantic import Field

from app.rules.measurables import GoalType, MeasurableStatus
from app.schemas.common import Number, RequestModel, ResponseModel
from app.schemas.users import UserRef


class GoalOut(ResponseModel):
    type: GoalType
    value: Number | None
    min: Number | None
    max: Number | None


class CellOut(ResponseModel):
    week_start: date
    value: Number | None
    status: MeasurableStatus


class MeasurableOut(ResponseModel):
    id: str
    name: str
    unit: str
    owner: UserRef
    goal: GoalOut
    cells: list[CellOut]


class ScorecardOut(ResponseModel):
    current_week: date
    last_closed_week: date
    weeks: list[date]
    measurables: list[MeasurableOut]


class ScoreIn(RequestModel):
    value: Annotated[Decimal, Field(allow_inf_nan=False, ge=-(10**12), le=10**12)]
