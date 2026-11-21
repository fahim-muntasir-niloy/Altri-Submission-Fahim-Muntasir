from datetime import date, datetime
from decimal import Decimal

from sqlalchemy import delete, select, text
from sqlalchemy.dialects.postgresql import insert
from sqlalchemy.ext.asyncio import AsyncSession

from app import models
from app.realtime.events import publish
from app.rules.measurables import Goal, measurable_status
from app.rules.weeks import last_closed_week, week_of, weeks_ending
from app.schemas.issues import IssueOut
from app.schemas.scorecard import CellOut, GoalOut, MeasurableOut, ScorecardOut
from app.schemas.users import UserRef
from app.services.access import TeamAccess
from app.services.issues import issue_out
from app.services.users import users_by_id
from app.utils.errors import ApiError, invalid, not_found
from app.utils.formatting import week_label


def _goal(m: models.Measurable) -> Goal:
    return Goal(type=m.goal_type, value=m.goal_value, min=m.goal_min, max=m.goal_max)  # type: ignore[arg-type]


async def _measurable(
    session: AsyncSession, access: TeamAccess, measurable_id: str
) -> models.Measurable:
    measurable = await session.scalar(
        select(models.Measurable).where(
            models.Measurable.id == measurable_id, models.Measurable.team_id == access.team_id
        )
    )
    if measurable is None:
        raise not_found("Measurable")
    return measurable


def _check_editable_week(week: date, now: datetime) -> None:
    window = weeks_ending(week_of(now))
    if week not in window:
        raise invalid(f"week_start must be a Monday from {window[0]} to {window[-1]}")


async def _score(session: AsyncSession, measurable_id: str, week: date) -> Decimal | None:
    return await session.scalar(
        select(models.Score.value).where(
            models.Score.measurable_id == measurable_id, models.Score.week_start == week
        )
    )


def _cell(m: models.Measurable, week: date, value: Decimal | None, now: datetime) -> CellOut:
    status = measurable_status(_goal(m), value, week, week_of(now))
    return CellOut(week_start=week, value=value, status=status)


async def get_scorecard(session: AsyncSession, access: TeamAccess, now: datetime) -> ScorecardOut:
    weeks = weeks_ending(week_of(now))
    measurables = (
        await session.scalars(
            select(models.Measurable)
            .where(models.Measurable.team_id == access.team_id)
            .order_by(models.Measurable.id)
        )
    ).all()
    scores = await session.execute(
        select(models.Score.measurable_id, models.Score.week_start, models.Score.value).where(
            models.Score.measurable_id.in_([m.id for m in measurables]),
            models.Score.week_start.between(weeks[0], weeks[-1]),
        )
    )
    values = {(row.measurable_id, row.week_start): row.value for row in scores}
    users = await users_by_id(session)
    return ScorecardOut(
        current_week=weeks[-1],
        last_closed_week=last_closed_week(now),
        weeks=weeks,
        measurables=[
            MeasurableOut(
                id=m.id,
                name=m.name,
                unit=m.unit,
                owner=UserRef.model_validate(users[m.owner_id]),
                goal=GoalOut(type=m.goal_type, value=m.goal_value, min=m.goal_min, max=m.goal_max),  # type: ignore[arg-type]
                cells=[_cell(m, w, values.get((m.id, w)), now) for w in weeks],
            )
            for m in measurables
        ],
    )


async def set_score(
    session: AsyncSession,
    access: TeamAccess,
    measurable_id: str,
    week: date,
    value: Decimal,
    now: datetime,
) -> CellOut:
    """Last save wins."""
    measurable = await _measurable(session, access, measurable_id)
    _check_editable_week(week, now)
    await session.execute(
        insert(models.Score)
        .values(measurable_id=measurable.id, week_start=week, value=value)
        .on_conflict_do_update(
            index_elements=["measurable_id", "week_start"], set_={"value": value}
        )
    )
    await publish(session, access.team_id, ["scorecard"])
    await session.commit()
    return _cell(measurable, week, value, now)


async def clear_score(
    session: AsyncSession, access: TeamAccess, measurable_id: str, week: date, now: datetime
) -> CellOut:
    measurable = await _measurable(session, access, measurable_id)
    _check_editable_week(week, now)
    await session.execute(
        delete(models.Score).where(
            models.Score.measurable_id == measurable.id, models.Score.week_start == week
        )
    )
    await publish(session, access.team_id, ["scorecard"])
    await session.commit()
    return _cell(measurable, week, None, now)


async def _unsolved_issue_for(
    session: AsyncSession, measurable_id: str, week: date
) -> models.Issue | None:
    return await session.scalar(
        select(models.Issue).where(
            models.Issue.source_measurable_id == measurable_id,
            models.Issue.source_week_start == week,
            models.Issue.solved_at.is_(None),
        )
    )


async def make_it_an_issue(
    session: AsyncSession, access: TeamAccess, measurable_id: str, week: date, now: datetime
) -> tuple[IssueOut, bool]:
    """Create the Issue for an off-track cell, or return the unsolved one. (issue, created)

    The partial unique index decides races: concurrent inserts for the same cell all end on
    one row, and the losers read it back.
    """
    measurable = await _measurable(session, access, measurable_id)
    _check_editable_week(week, now)

    if (
        _cell(measurable, week, await _score(session, measurable.id, week), now).status
        != "off_track"
    ):
        existing = await _unsolved_issue_for(session, measurable.id, week)
        if existing is None:
            raise ApiError(409, "not_off_track", "Only an off-track cell can become an Issue")
        return await issue_out(session, existing), False

    created_id = await session.scalar(
        insert(models.Issue)
        .values(
            team_id=access.team_id,
            title=f"{measurable.name}, week of {week_label(week)}",
            owner_id=access.user.id,
            created_at=now,
            source_measurable_id=measurable.id,
            source_week_start=week,
        )
        .on_conflict_do_nothing(
            index_elements=["source_measurable_id", "source_week_start"],
            index_where=text("solved_at IS NULL AND source_measurable_id IS NOT NULL"),
        )
        .returning(models.Issue.id)
    )
    if created_id is not None:
        await publish(session, access.team_id, ["issues"])
    await session.commit()

    issue = await _unsolved_issue_for(session, measurable.id, week)
    if issue is None:  # the winner was solved in between; extremely unlikely, safe to retry
        raise ApiError(409, "conflict", "The Issue changed while creating it; try again")
    return await issue_out(session, issue), created_id is not None
