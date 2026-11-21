"""Meeting lifecycle: start, join, move between sections, rate, end, summary.

Concurrency: every state change is a conditional UPDATE or runs under a share lock on the
meeting row (`_lock_active`). Ending takes the row's write lock, so a rating, a join, a solved
Issue or a new To-Do either commits before the summary snapshot is taken, or sees the
meeting as ended. No in-process locks.
"""

from dataclasses import asdict
from datetime import datetime

from sqlalchemy import select, update
from sqlalchemy.dialects.postgresql import insert
from sqlalchemy.ext.asyncio import AsyncSession

from app import models
from app.realtime.events import publish
from app.rules.measurables import Goal
from app.rules.meetings import AGENDA, Section, summarize_meeting
from app.rules.weeks import last_closed_week, local_date
from app.schemas.issues import IssueRef
from app.schemas.meetings import (
    AgendaItemOut,
    MeasurableStatusOut,
    MeetingOut,
    MeetingSummaryOut,
    RatingOut,
    SummaryTodoOut,
)
from app.schemas.users import UserOut, UserRef
from app.services.access import TeamAccess
from app.services.teams import can_own
from app.services.todos import list_todos
from app.services.users import users_by_id
from app.utils.errors import ApiError, not_found


def _ended() -> ApiError:
    return ApiError(409, "meeting_ended", "This meeting has ended")


def _not_facilitator() -> ApiError:
    return ApiError(403, "not_facilitator", "Only the facilitator can do this")


async def active_meeting_id(session: AsyncSession, access: TeamAccess) -> str | None:
    """The team's running meeting, so Issues solved and To-Dos added in it are linked.

    The share lock makes a concurrent "end" wait until this transaction commits, so the
    summary snapshot includes what was linked here.
    """
    return await session.scalar(
        select(models.Meeting.id)
        .where(models.Meeting.team_id == access.team_id, models.Meeting.ended_at.is_(None))
        .with_for_update(read=True)
    )


async def _meeting(session: AsyncSession, access: TeamAccess, meeting_id: str) -> models.Meeting:
    meeting = await session.scalar(
        select(models.Meeting).where(
            models.Meeting.id == meeting_id, models.Meeting.team_id == access.team_id
        )
    )
    if meeting is None:
        raise not_found("Meeting")
    return meeting


async def _lock_active(
    session: AsyncSession, access: TeamAccess, meeting_id: str
) -> models.Meeting:
    meeting = await session.scalar(
        select(models.Meeting)
        .where(models.Meeting.id == meeting_id, models.Meeting.team_id == access.team_id)
        .with_for_update(read=True)
    )
    if meeting is None:
        raise not_found("Meeting")
    if meeting.ended_at is not None:
        raise _ended()
    return meeting


async def meeting_out(
    session: AsyncSession, access: TeamAccess, meeting: models.Meeting, now: datetime
) -> MeetingOut:
    users = await users_by_id(session)
    attendee_ids = (
        await session.scalars(
            select(models.MeetingAttendee.user_id).where(
                models.MeetingAttendee.meeting_id == meeting.id
            )
        )
    ).all()
    ratings = (
        await session.scalars(
            select(models.MeetingRating)
            .where(models.MeetingRating.meeting_id == meeting.id)
            .order_by(models.MeetingRating.user_id)
        )
    ).all()
    solved = (
        await session.scalars(
            select(models.Issue)
            .where(models.Issue.solved_in_meeting_id == meeting.id)
            .order_by(models.Issue.solved_at, models.Issue.id)
        )
    ).all()
    return MeetingOut(
        id=meeting.id,
        team_id=meeting.team_id,
        facilitator=UserRef.model_validate(users[meeting.facilitator_id]),
        started_at=meeting.started_at,
        ended_at=meeting.ended_at,
        section=meeting.section,  # type: ignore[arg-type]
        section_started_at=meeting.section_started_at,
        server_now=now,
        agenda=[AgendaItemOut(section=s, minutes=m) for s, m in AGENDA],
        attendees=sorted(
            (UserOut.model_validate(users[u]) for u in attendee_ids), key=lambda u: u.name
        ),
        ratings=[RatingOut(user_id=r.user_id, rating=r.rating) for r in ratings],
        issues_solved=[IssueRef(id=i.id, title=i.title) for i in solved],
        todos_created=await list_todos(session, access, local_date(now), meeting.id),
    )


async def get_meeting(
    session: AsyncSession, access: TeamAccess, meeting_id: str, now: datetime
) -> MeetingOut:
    return await meeting_out(session, access, await _meeting(session, access, meeting_id), now)


async def get_active(session: AsyncSession, access: TeamAccess, now: datetime) -> MeetingOut:
    meeting = await session.scalar(
        select(models.Meeting).where(
            models.Meeting.team_id == access.team_id, models.Meeting.ended_at.is_(None)
        )
    )
    if meeting is None:
        raise ApiError(404, "not_found", "No meeting is running for this team")
    return await meeting_out(session, access, meeting, now)


async def start(session: AsyncSession, access: TeamAccess, now: datetime) -> MeetingOut:
    """The caller becomes facilitator. The partial unique index allows one active meeting."""
    meeting_id = await session.scalar(
        insert(models.Meeting)
        .values(
            team_id=access.team_id,
            facilitator_id=access.user.id,
            started_at=now,
            section=AGENDA[0][0],
            section_started_at=now,
        )
        .on_conflict_do_nothing(
            index_elements=["team_id"], index_where=models.Meeting.ended_at.is_(None)
        )
        .returning(models.Meeting.id)
    )
    if meeting_id is None:
        raise ApiError(409, "meeting_active", "A meeting is already running for this team")
    session.add(models.MeetingAttendee(meeting_id=meeting_id, user_id=access.user.id))
    await publish(session, access.team_id, ["meeting"], meeting_id)
    await session.commit()
    return await get_meeting(session, access, meeting_id, now)


async def join(
    session: AsyncSession, access: TeamAccess, meeting_id: str, now: datetime
) -> MeetingOut:
    """Anyone who can read the team can join. Joining twice is fine."""
    await _lock_active(session, access, meeting_id)
    await session.execute(
        insert(models.MeetingAttendee)
        .values(meeting_id=meeting_id, user_id=access.user.id)
        .on_conflict_do_nothing()
    )
    await publish(session, access.team_id, ["meeting"], meeting_id)
    await session.commit()
    return await get_meeting(session, access, meeting_id, now)


async def set_section(
    session: AsyncSession, access: TeamAccess, meeting_id: str, section: Section, now: datetime
) -> MeetingOut:
    """Facilitator only, any section. Choosing the current one again keeps its timer."""
    changed = await session.scalar(
        update(models.Meeting)
        .where(
            models.Meeting.id == meeting_id,
            models.Meeting.team_id == access.team_id,
            models.Meeting.ended_at.is_(None),
            models.Meeting.facilitator_id == access.user.id,
            models.Meeting.section.is_distinct_from(section),
        )
        .values(section=section, section_started_at=now)
        .returning(models.Meeting.id)
    )
    if changed is not None:
        await publish(session, access.team_id, ["meeting"], meeting_id)
    await session.commit()
    if changed is None:
        meeting = await _meeting(session, access, meeting_id)
        if meeting.ended_at is not None:
            raise _ended()
        if meeting.facilitator_id != access.user.id:
            raise _not_facilitator()
    return await get_meeting(session, access, meeting_id, now)


async def rate(
    session: AsyncSession, access: TeamAccess, meeting_id: str, rating: int, now: datetime
) -> MeetingOut:
    """Attending Admins and Team Members rate 1-10 in Conclude, and can change it until the end."""
    meeting = await _lock_active(session, access, meeting_id)
    if meeting.section != "conclude":
        raise ApiError(409, "not_in_conclude", "Ratings open in Conclude")
    if not can_own(access.user):
        raise ApiError(403, "forbidden", "Observers can't rate")
    attending = await session.scalar(
        select(models.MeetingAttendee).where(
            models.MeetingAttendee.meeting_id == meeting_id,
            models.MeetingAttendee.user_id == access.user.id,
        )
    )
    if attending is None:
        raise ApiError(409, "not_attending", "Join the meeting before rating it")
    await session.execute(
        insert(models.MeetingRating)
        .values(meeting_id=meeting_id, user_id=access.user.id, rating=rating)
        .on_conflict_do_update(index_elements=["meeting_id", "user_id"], set_={"rating": rating})
    )
    await publish(session, access.team_id, ["meeting"], meeting_id)
    await session.commit()
    return await get_meeting(session, access, meeting_id, now)


async def end(
    session: AsyncSession, access: TeamAccess, meeting_id: str, now: datetime
) -> MeetingOut:
    """Facilitator only, from any section. Writes the summary snapshot in the same transaction."""
    ended = await session.scalar(
        update(models.Meeting)
        .where(
            models.Meeting.id == meeting_id,
            models.Meeting.team_id == access.team_id,
            models.Meeting.ended_at.is_(None),
            models.Meeting.facilitator_id == access.user.id,
        )
        .values(ended_at=now)
        .returning(models.Meeting)
    )
    if ended is None:
        meeting = await _meeting(session, access, meeting_id)
        raise _ended() if meeting.ended_at is not None else _not_facilitator()

    session.add(await _snapshot(session, access, ended, now))
    await publish(session, access.team_id, ["meeting"], meeting_id)
    await session.commit()
    return await get_meeting(session, access, meeting_id, now)


async def _snapshot(
    session: AsyncSession, access: TeamAccess, meeting: models.Meeting, now: datetime
) -> models.MeetingSummarySnapshot:
    reviewed = last_closed_week(meeting.started_at)
    measurables = (
        await session.scalars(
            select(models.Measurable).where(models.Measurable.team_id == access.team_id)
        )
    ).all()
    scores = await session.execute(
        select(models.Score.measurable_id, models.Score.value).where(
            models.Score.measurable_id.in_([m.id for m in measurables]),
            models.Score.week_start == reviewed,
        )
    )

    solved = await session.scalars(
        select(models.Issue.id).where(models.Issue.solved_in_meeting_id == meeting.id)
    )
    created = await session.scalars(
        select(models.Todo.id).where(models.Todo.created_in_meeting_id == meeting.id)
    )
    attendees = await session.scalars(
        select(models.MeetingAttendee.user_id).where(
            models.MeetingAttendee.meeting_id == meeting.id
        )
    )
    ratings = await session.scalars(
        select(models.MeetingRating.rating).where(models.MeetingRating.meeting_id == meeting.id)
    )
    summary = summarize_meeting(
        started_at=meeting.started_at,
        goals={
            m.id: Goal(m.goal_type, m.goal_value, m.goal_min, m.goal_max)  # type: ignore[arg-type]
            for m in measurables
        },
        scores={row.measurable_id: row.value for row in scores},
        issues_solved=solved.all(),
        todos_created=created.all(),
        attendee_ids=attendees.all(),
        ratings=ratings.all(),
    )
    return models.MeetingSummarySnapshot(meeting_id=meeting.id, **asdict(summary), created_at=now)


async def summary(session: AsyncSession, access: TeamAccess, meeting_id: str) -> MeetingSummaryOut:
    meeting = await _meeting(session, access, meeting_id)
    snapshot = await session.get(models.MeetingSummarySnapshot, meeting_id)
    if meeting.ended_at is None or snapshot is None:
        raise ApiError(409, "meeting_active", "The summary is ready when the meeting ends")

    users = await users_by_id(session)
    names = {
        row.id: row.name
        for row in await session.execute(
            select(models.Measurable.id, models.Measurable.name).where(
                models.Measurable.team_id == access.team_id
            )
        )
    }
    issues = (
        await session.scalars(
            select(models.Issue).where(models.Issue.id.in_(snapshot.issues_solved))
        )
    ).all()
    todos = (
        await session.scalars(select(models.Todo).where(models.Todo.id.in_(snapshot.todos_created)))
    ).all()
    return MeetingSummaryOut(
        meeting_id=meeting.id,
        started_at=meeting.started_at,
        ended_at=meeting.ended_at,
        scorecard_week=snapshot.scorecard_week,
        measurables=[
            MeasurableStatusOut(measurable_id=m, name=names.get(m, m), status=status)  # type: ignore[arg-type]
            for m, status in sorted(snapshot.measurable_status.items())
        ],
        issues_solved=[
            IssueRef(id=i.id, title=i.title) for i in sorted(issues, key=lambda i: i.id)
        ],
        todos_created=[
            SummaryTodoOut(
                id=t.id,
                title=t.title,
                owner=UserRef.model_validate(users[t.owner_id]),
                due_date=t.due_date,
            )
            for t in sorted(todos, key=lambda t: t.id)
        ],
        attendees=[UserRef.model_validate(users[u]) for u in snapshot.attendee_ids],
        rating=snapshot.rating,
    )
