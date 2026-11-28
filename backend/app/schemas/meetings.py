from datetime import date, datetime
from typing import Annotated

from pydantic import Field

from app.rules.measurables import MeasurableStatus
from app.rules.meetings import Section
from app.schemas.common import Number, RequestModel, ResponseModel
from app.schemas.issues import IssueRef
from app.schemas.todos import TodoOut
from app.schemas.users import UserOut, UserRef


class AgendaItemOut(ResponseModel):
    section: Section
    minutes: int


class RatingOut(ResponseModel):
    user_id: str
    rating: int


class MeetingOut(ResponseModel):
    """Full meeting state, sent on connect and after every change."""

    id: str
    team_id: str
    facilitator: UserRef
    started_at: datetime
    ended_at: datetime | None
    section: Section | None
    section_started_at: datetime | None
    wrapping_up_at: datetime | None = Field(
        description="Set while the facilitator is ending the meeting and attendees are rating"
    )
    server_now: datetime = Field(
        description="Server clock when this state was built; clients use it to correct skew"
    )
    agenda: list[AgendaItemOut]
    attendees: list[UserOut]
    ratings: list[RatingOut]
    issues_solved: list[IssueRef]
    todos_created: list[TodoOut]


class SectionIn(RequestModel):
    section: Section


class RatingIn(RequestModel):
    rating: Annotated[int, Field(ge=1, le=10)]


class MeasurableStatusOut(ResponseModel):
    measurable_id: str
    name: str
    status: MeasurableStatus


class SummaryTodoOut(ResponseModel):
    id: str
    title: str
    owner: UserRef
    due_date: date


class MeetingSummaryOut(ResponseModel):
    """Snapshot taken when the meeting ended; later edits don't change it."""

    meeting_id: str
    started_at: datetime
    ended_at: datetime
    scorecard_week: date
    measurables: list[MeasurableStatusOut]
    issues_solved: list[IssueRef]
    todos_created: list[SummaryTodoOut]
    attendees: list[UserRef]
    rating: Number | None
