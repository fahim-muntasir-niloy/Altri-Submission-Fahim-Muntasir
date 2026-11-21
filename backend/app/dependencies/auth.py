from typing import Annotated

from fastapi import Depends
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy.ext.asyncio import AsyncSession

from app import models
from app.core.security import user_id_from_token
from app.dependencies.db import Session
from app.utils.errors import ApiError

_bearer = HTTPBearer(auto_error=False, description="Token from POST /auth/login")


async def user_for_token(session: AsyncSession, token: str | None) -> models.User:
    """Shared by HTTP (bearer header) and the meeting WebSocket (query parameter)."""
    user_id = user_id_from_token(token) if token else None
    user = await session.get(models.User, user_id) if user_id else None
    if user is None:
        raise ApiError(401, "not_authenticated", "Sign in first")
    return user


async def current_user(
    session: Session,
    credentials: Annotated[HTTPAuthorizationCredentials | None, Depends(_bearer)],
) -> models.User:
    return await user_for_token(session, credentials.credentials if credentials else None)


CurrentUser = Annotated[models.User, Depends(current_user)]
