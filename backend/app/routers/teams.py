from fastapi import APIRouter

from app.dependencies.access import TeamRead
from app.dependencies.db import Session
from app.schemas.teams import MemberOut, TeamOut
from app.services import teams
from app.utils.errors import READ_ERRORS

router = APIRouter(prefix="/teams/{team_id}", tags=["teams"])


@router.get("", summary="One team", response_model=TeamOut, responses=READ_ERRORS)
async def get_team(access: TeamRead) -> TeamOut:
    return TeamOut.model_validate(access.team)


@router.get(
    "/members",
    summary="Team members, with who can own To-Dos",
    response_model=list[MemberOut],
    responses=READ_ERRORS,
)
async def list_members(access: TeamRead, session: Session) -> list[MemberOut]:
    return await teams.members(session, access)
