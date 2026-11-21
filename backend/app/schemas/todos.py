from datetime import date, datetime

from pydantic import Field

from app.schemas.common import RequestModel, ResponseModel
from app.schemas.users import UserRef


class TodoIssueRef(ResponseModel):
    id: str
    title: str


class TodoOut(ResponseModel):
    id: str
    title: str
    owner: UserRef
    due_date: date
    done_at: datetime | None
    overdue: bool
    source_issue: TodoIssueRef | None
    created_at: datetime


class TodoUpdateIn(RequestModel):
    done: bool


class CompletionOut(ResponseModel):
    week_start: date
    due: int
    done: int
    rate_percent: int | None = Field(description="null when nothing was due")
    meets_target: bool | None = Field(description="done / due >= 90%; null when nothing was due")
