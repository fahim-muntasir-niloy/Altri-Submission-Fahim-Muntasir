from datetime import date, datetime

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app import models
from app.realtime.events import publish
from app.rules.todos import TodoFacts, completion_for_week, is_overdue
from app.schemas.issues import IssueRef
from app.schemas.todos import CompletionOut, TodoOut
from app.schemas.users import UserRef
from app.services.access import TeamAccess
from app.services.users import users_by_id
from app.utils.errors import not_found


def _facts(todo: models.Todo) -> TodoFacts:
    return TodoFacts(id=todo.id, due_date=todo.due_date, done_at=todo.done_at)


def _out(
    todo: models.Todo,
    users: dict[str, models.User],
    issue_titles: dict[str, str],
    today: date,
) -> TodoOut:
    source = None
    if todo.source_issue_id is not None:
        source = IssueRef(id=todo.source_issue_id, title=issue_titles[todo.source_issue_id])
    return TodoOut(
        id=todo.id,
        title=todo.title,
        owner=UserRef.model_validate(users[todo.owner_id]),
        due_date=todo.due_date,
        done_at=todo.done_at,
        overdue=is_overdue(_facts(todo), today),
        source_issue=source,
        created_at=todo.created_at,
    )


async def _issue_titles(session: AsyncSession, team_id: str) -> dict[str, str]:
    rows = await session.execute(
        select(models.Issue.id, models.Issue.title).where(models.Issue.team_id == team_id)
    )
    return {row.id: row.title for row in rows}


async def todo_out(session: AsyncSession, todo: models.Todo, today: date) -> TodoOut:
    return _out(todo, await users_by_id(session), await _issue_titles(session, todo.team_id), today)


async def list_todos(
    session: AsyncSession, access: TeamAccess, today: date, created_in_meeting: str | None = None
) -> list[TodoOut]:
    """The team's To-Dos, or only those created during one meeting."""
    query = select(models.Todo).where(models.Todo.team_id == access.team_id)
    if created_in_meeting is not None:
        query = query.where(models.Todo.created_in_meeting_id == created_in_meeting)
    todos = (await session.scalars(query.order_by(models.Todo.due_date, models.Todo.id))).all()
    users = await users_by_id(session)
    titles = await _issue_titles(session, access.team_id)
    return [_out(t, users, titles, today) for t in todos]


async def _team_facts(session: AsyncSession, access: TeamAccess) -> list[TodoFacts]:
    todos = (
        await session.scalars(select(models.Todo).where(models.Todo.team_id == access.team_id))
    ).all()
    return [_facts(t) for t in todos]


def _completion_out(facts: list[TodoFacts], week: date) -> CompletionOut:
    result = completion_for_week(facts, week)
    if result is None:
        return CompletionOut(week_start=week, due=0, done=0, rate_percent=None, meets_target=None)
    return CompletionOut(
        week_start=week,
        due=result.due,
        done=result.done,
        rate_percent=result.rate_percent,
        meets_target=result.meets_target,
    )


async def completion(session: AsyncSession, access: TeamAccess, week: date) -> CompletionOut:
    return _completion_out(await _team_facts(session, access), week)


async def completion_by_week(
    session: AsyncSession, access: TeamAccess, weeks: list[date]
) -> list[CompletionOut]:
    """One completion per week, from a single read of the team's To-Dos."""
    facts = await _team_facts(session, access)
    return [_completion_out(facts, week) for week in weeks]


async def set_done(
    session: AsyncSession,
    access: TeamAccess,
    todo_id: str,
    done: bool,
    now: datetime,
    today: date,
) -> TodoOut:
    todo = await session.scalar(
        select(models.Todo).where(models.Todo.id == todo_id, models.Todo.team_id == access.team_id)
    )
    if todo is None:
        raise not_found("To-Do")
    if not done:
        todo.done_at = None
    elif todo.done_at is None:
        # Marking an already-done To-Do keeps its original time, which completion depends on.
        todo.done_at = now
    # A To-Do created in a meeting is part of that meeting's state.
    await publish(session, access.team_id, ["todos"], todo.created_in_meeting_id)
    await session.commit()
    return await todo_out(session, todo, today)
