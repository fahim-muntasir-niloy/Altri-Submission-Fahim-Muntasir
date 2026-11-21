from fastapi import APIRouter

from app.core import clock
from app.dependencies.access import TeamRead
from app.dependencies.db import Session
from app.schemas.rocks import RocksOut
from app.services import rocks
from app.utils.errors import READ_ERRORS

router = APIRouter(prefix="/teams/{team_id}/rocks", tags=["rocks"])


@router.get(
    "",
    summary="The current quarter's Rocks with status, progress and Milestones",
    response_model=RocksOut,
    responses=READ_ERRORS,
)
async def list_rocks(access: TeamRead, session: Session) -> RocksOut:
    return await rocks.current_rocks(session, access, clock.today())
