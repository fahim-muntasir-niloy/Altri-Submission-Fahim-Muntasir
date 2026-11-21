from fastapi import APIRouter

from app.core.security import issue_token
from app.dependencies.auth import CurrentUser
from app.dependencies.db import Session
from app.schemas.auth import LoginIn, LoginOut, MeOut
from app.schemas.teams import TeamOut
from app.schemas.users import UserOut
from app.services.teams import teams_for
from app.services.users import all_users, get_user
from app.utils.errors import error_responses, not_found

router = APIRouter(tags=["auth"])


@router.get("/users", summary="Seeded users for the sign-in switcher", response_model=list[UserOut])
async def list_users(session: Session) -> list[UserOut]:
    return [UserOut.model_validate(u) for u in await all_users(session)]


@router.post(
    "/auth/login",
    summary="Sign in as a seeded user",
    response_model=LoginOut,
    responses=error_responses(404, 422),
)
async def login(body: LoginIn, session: Session) -> LoginOut:
    user = await get_user(session, body.user_id)
    if user is None:
        raise not_found("User")
    return LoginOut(token=issue_token(user.id), user=UserOut.model_validate(user))


@router.get(
    "/me",
    summary="The signed-in user and the teams they can open",
    response_model=MeOut,
    responses=error_responses(401),
)
async def me(user: CurrentUser, session: Session) -> MeOut:
    teams = await teams_for(session, user)
    return MeOut(
        user=UserOut.model_validate(user), teams=[TeamOut.model_validate(t) for t in teams]
    )
