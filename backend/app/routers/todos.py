from datetime import date

from fastapi import APIRouter

from app.core import clock
from app.dependencies.access import TeamRead, TeamWrite
from app.dependencies.db import Session
from app.rules.weeks import last_closed_week
from app.schemas.todos import CompletionOut, TodoOut, TodoUpdateIn
from app.services import todos
from app.utils.errors import READ_ERRORS, WRITE_ERRORS, error_responses
from app.utils.params import PathId

router = APIRouter(prefix="/teams/{team_id}/todos", tags=["todos"])


@router.get(
    "",
    summary="The team's To-Dos, with overdue flagged",
    response_model=list[TodoOut],
    responses=READ_ERRORS,
)
async def list_todos(access: TeamRead, session: Session) -> list[TodoOut]:
    return await todos.list_todos(session, access, clock.today())


@router.get(
    "/completion",
    summary="To-Do completion rate for a week (default: the last closed week)",
    response_model=CompletionOut,
    responses=error_responses(401, 403, 404, 422),
)
async def completion(
    access: TeamRead, session: Session, week_start: date | None = None
) -> CompletionOut:
    week = week_start or last_closed_week(clock.now())
    return await todos.completion(session, access, week)


@router.patch(
    "/{todo_id}",
    summary="Mark a To-Do done, or undo",
    response_model=TodoOut,
    responses=WRITE_ERRORS,
)
async def update_todo(
    access: TeamWrite, session: Session, todo_id: PathId, body: TodoUpdateIn
) -> TodoOut:
    return await todos.set_done(session, access, todo_id, body.done, clock.now(), clock.today())
