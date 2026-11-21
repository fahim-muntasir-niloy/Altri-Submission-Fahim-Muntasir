from datetime import date, datetime

from pydantic import Field

from app.schemas.common import Id, Note, Priority, RequestModel, ResponseModel, Title
from app.schemas.users import UserRef


class IssueRef(ResponseModel):
    id: str
    title: str


class IssueSourceOut(ResponseModel):
    measurable_id: str
    measurable_name: str
    week_start: date


class IssueOut(ResponseModel):
    id: str
    title: str
    owner: UserRef
    priority: int | None
    created_at: datetime
    solved_at: datetime | None
    resolution_note: str | None
    source: IssueSourceOut | None


class IssueCreateIn(RequestModel):
    title: Title
    priority: Priority | None = None


class IssuePriorityIn(RequestModel):
    priority: Priority | None = Field(description="1 (low) to 5 (high), or null for none")


class IssueSolveIn(RequestModel):
    resolution_note: Note


class IssueTodoIn(RequestModel):
    title: Title
    owner_id: Id
