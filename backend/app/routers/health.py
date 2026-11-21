from typing import Literal

from fastapi import APIRouter
from pydantic import AwareDatetime, BaseModel
from sqlalchemy import text

from app.core import clock
from app.dependencies.db import Session

router = APIRouter(tags=["health"])


class Health(BaseModel):
    status: Literal["ok"]
    now: AwareDatetime


@router.get("/health", summary="Liveness and database check", response_model=Health)
async def health(session: Session) -> Health:
    await session.execute(text("SELECT 1"))
    return Health(status="ok", now=clock.now())
