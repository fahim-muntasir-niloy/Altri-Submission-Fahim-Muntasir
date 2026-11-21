from collections import defaultdict
from datetime import date

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app import models
from app.rules.rocks import MilestoneFacts, is_past_due, rock_progress, rock_status
from app.rules.weeks import quarter_of
from app.schemas.rocks import MilestoneOut, RockOut, RocksOut
from app.schemas.users import UserRef
from app.services.access import TeamAccess
from app.services.users import users_by_id


async def current_rocks(session: AsyncSession, access: TeamAccess, today: date) -> RocksOut:
    quarter = quarter_of(today)
    rocks = (
        await session.scalars(
            select(models.Rock)
            .where(models.Rock.team_id == access.team_id, models.Rock.quarter == quarter)
            .order_by(models.Rock.id)
        )
    ).all()
    milestones: dict[str, list[models.Milestone]] = defaultdict(list)
    for m in await session.scalars(
        select(models.Milestone)
        .where(models.Milestone.rock_id.in_([r.id for r in rocks]))
        .order_by(models.Milestone.due_date, models.Milestone.id)
    ):
        milestones[m.rock_id].append(m)

    users = await users_by_id(session)
    out: list[RockOut] = []
    for rock in rocks:
        facts = [MilestoneFacts(due_date=m.due_date, done=m.done) for m in milestones[rock.id]]
        out.append(
            RockOut(
                id=rock.id,
                title=rock.title,
                owner=UserRef.model_validate(users[rock.owner_id]),
                status=rock_status(rock.status, facts, today),  # type: ignore[arg-type]
                progress_percent=rock_progress(rock.status, facts),  # type: ignore[arg-type]
                milestones=[
                    MilestoneOut(
                        id=m.id,
                        title=m.title,
                        due_date=m.due_date,
                        done=m.done,
                        past_due=is_past_due(f, today),
                    )
                    for m, f in zip(milestones[rock.id], facts, strict=True)
                ],
            )
        )
    return RocksOut(quarter=quarter, rocks=out)
