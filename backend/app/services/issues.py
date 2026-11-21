from collections.abc import Sequence
from datetime import date, datetime, timedelta
from typing import Literal

from sqlalchemy import select, update
from sqlalchemy.ext.asyncio import AsyncSession

from app import models
from app.realtime.events import publish
from app.rules.issues import IssueFacts, unsolved_in_order
from app.schemas.issues import IssueCreateIn, IssueOut, IssueSourceOut, IssueTodoIn
from app.schemas.todos import TodoOut
from app.schemas.users import UserRef
from app.services.access import TeamAccess
from app.services.meetings import active_meeting_id
from app.services.teams import is_owner_candidate
from app.services.todos import todo_out
from app.services.users import users_by_id
from app.utils.errors import ApiError, invalid, not_found

TODO_DUE_IN = timedelta(days=7)


def _out(
    issue: models.Issue, users: dict[str, models.User], measurable_names: dict[str, str]
) -> IssueOut:
    source = None
    if issue.source_measurable_id is not None and issue.source_week_start is not None:
        source = IssueSourceOut(
            measurable_id=issue.source_measurable_id,
            measurable_name=measurable_names[issue.source_measurable_id],
            week_start=issue.source_week_start,
        )
    return IssueOut(
        id=issue.id,
        title=issue.title,
        owner=UserRef.model_validate(users[issue.owner_id]),
        priority=issue.priority,
        created_at=issue.created_at,
        solved_at=issue.solved_at,
        resolution_note=issue.resolution_note,
        source=source,
    )


async def _measurable_names(session: AsyncSession, team_id: str) -> dict[str, str]:
    rows = await session.execute(
        select(models.Measurable.id, models.Measurable.name).where(
            models.Measurable.team_id == team_id
        )
    )
    return {row.id: row.name for row in rows}


async def issue_out(session: AsyncSession, issue: models.Issue) -> IssueOut:
    return _out(issue, await users_by_id(session), await _measurable_names(session, issue.team_id))


async def _issue(session: AsyncSession, access: TeamAccess, issue_id: str) -> models.Issue:
    issue = await session.scalar(
        select(models.Issue).where(
            models.Issue.id == issue_id, models.Issue.team_id == access.team_id
        )
    )
    if issue is None:
        raise not_found("Issue")
    return issue


async def list_issues(
    session: AsyncSession, access: TeamAccess, status: Literal["unsolved", "solved"]
) -> list[IssueOut]:
    """Unsolved in Issue order (brief 2.6); solved newest first."""
    issues: Sequence[models.Issue] = (
        await session.scalars(select(models.Issue).where(models.Issue.team_id == access.team_id))
    ).all()
    if status == "unsolved":
        by_id = {i.id: i for i in issues}
        facts = [IssueFacts(i.id, i.priority, i.created_at, i.solved_at) for i in issues]
        ordered = [by_id[f.id] for f in unsolved_in_order(facts)]
    else:
        solved = [i for i in issues if i.solved_at is not None]
        ordered = sorted(solved, key=lambda i: (i.solved_at, i.id), reverse=True)
    users = await users_by_id(session)
    names = await _measurable_names(session, access.team_id)
    return [_out(i, users, names) for i in ordered]


async def create_issue(
    session: AsyncSession, access: TeamAccess, body: IssueCreateIn, now: datetime
) -> IssueOut:
    issue = models.Issue(
        team_id=access.team_id,
        title=body.title,
        owner_id=access.user.id,
        priority=body.priority,
        created_at=now,
    )
    session.add(issue)
    await publish(session, access.team_id, ["issues"])
    await session.commit()
    return await issue_out(session, issue)


async def set_priority(
    session: AsyncSession, access: TeamAccess, issue_id: str, priority: int | None
) -> IssueOut:
    issue = await _issue(session, access, issue_id)
    issue.priority = priority
    await publish(session, access.team_id, ["issues"])
    await session.commit()
    return await issue_out(session, issue)


async def solve(
    session: AsyncSession, access: TeamAccess, issue_id: str, note: str, now: datetime
) -> IssueOut:
    issue = await _issue(session, access, issue_id)
    meeting_id = await active_meeting_id(session, access)
    # Conditional update: of two people solving at once, only the first note is kept.
    solved_id = await session.scalar(
        update(models.Issue)
        .where(models.Issue.id == issue.id, models.Issue.solved_at.is_(None))
        .values(
            solved_at=now,
            resolution_note=note,
            solved_in_meeting_id=meeting_id,
        )
        .returning(models.Issue.id)
    )
    if solved_id is not None:
        await publish(session, access.team_id, ["issues"], meeting_id)
    await session.commit()
    if solved_id is None:
        raise ApiError(409, "already_solved", "This Issue is already solved")
    await session.refresh(issue)
    return await issue_out(session, issue)


async def add_todo(
    session: AsyncSession,
    access: TeamAccess,
    issue_id: str,
    body: IssueTodoIn,
    today: date,
    now: datetime,
) -> TodoOut:
    issue = await _issue(session, access, issue_id)
    if not await is_owner_candidate(session, access, body.owner_id):
        raise invalid("owner_id must be an Admin or Team Member of this team")
    meeting_id = await active_meeting_id(session, access)
    todo = models.Todo(
        team_id=access.team_id,
        title=body.title,
        owner_id=body.owner_id,
        due_date=today + TODO_DUE_IN,
        source_issue_id=issue.id,
        created_at=now,
        created_in_meeting_id=meeting_id,
    )
    session.add(todo)
    await publish(session, access.team_id, ["todos"], meeting_id)
    await session.commit()
    return await todo_out(session, todo, today)
