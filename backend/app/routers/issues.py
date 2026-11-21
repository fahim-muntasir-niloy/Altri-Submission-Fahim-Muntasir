from typing import Annotated, Literal

from fastapi import APIRouter, Query, status

from app.core import clock
from app.dependencies.access import TeamRead, TeamWrite
from app.dependencies.db import Session
from app.schemas.issues import IssueCreateIn, IssueOut, IssuePriorityIn, IssueSolveIn, IssueTodoIn
from app.schemas.todos import TodoOut
from app.services import issues
from app.utils.errors import READ_ERRORS, WRITE_ERRORS, error_responses
from app.utils.params import PathId

router = APIRouter(prefix="/teams/{team_id}/issues", tags=["issues"])


@router.get(
    "",
    summary="Unsolved Issues in Issue order, or solved Issues newest first",
    response_model=list[IssueOut],
    responses=READ_ERRORS,
)
async def list_issues(
    access: TeamRead,
    session: Session,
    status_filter: Annotated[Literal["unsolved", "solved"], Query(alias="status")] = "unsolved",
) -> list[IssueOut]:
    return await issues.list_issues(session, access, status_filter)


@router.post(
    "",
    summary="Create an Issue owned by the caller",
    response_model=IssueOut,
    status_code=status.HTTP_201_CREATED,
    responses=WRITE_ERRORS,
)
async def create_issue(access: TeamWrite, session: Session, body: IssueCreateIn) -> IssueOut:
    return await issues.create_issue(session, access, body, clock.now())


@router.patch(
    "/{issue_id}",
    summary="Set an Issue's priority",
    response_model=IssueOut,
    responses=WRITE_ERRORS,
)
async def set_priority(
    access: TeamWrite, session: Session, issue_id: PathId, body: IssuePriorityIn
) -> IssueOut:
    return await issues.set_priority(session, access, issue_id, body.priority)


@router.post(
    "/{issue_id}/solve",
    summary="Solve an Issue with a resolution note",
    response_model=IssueOut,
    responses=error_responses(401, 403, 404, 409, 422),
)
async def solve(
    access: TeamWrite, session: Session, issue_id: PathId, body: IssueSolveIn
) -> IssueOut:
    return await issues.solve(session, access, issue_id, body.resolution_note, clock.now())


@router.post(
    "/{issue_id}/todos",
    summary="Add a To-Do linked to an Issue, due in 7 days",
    response_model=TodoOut,
    status_code=status.HTTP_201_CREATED,
    responses=WRITE_ERRORS,
)
async def add_todo(
    access: TeamWrite, session: Session, issue_id: PathId, body: IssueTodoIn
) -> TodoOut:
    return await issues.add_todo(session, access, issue_id, body, clock.today(), clock.now())
