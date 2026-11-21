from typing import Annotated, Literal

from fastapi import Depends, FastAPI
from pydantic import AwareDatetime, BaseModel
from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from app import clock
from app.db import get_session

app = FastAPI(title="ALTRI Submission FAHIM MUNTASIR", version="0.1.0")


class Health(BaseModel):
    status: Literal["ok"]
    now: AwareDatetime


@app.get("/health", summary="Liveness and database check", response_model=Health)
async def health(session: Annotated[AsyncSession, Depends(get_session)]) -> Health:
    await session.execute(text("SELECT 1"))
    return Health(status="ok", now=clock.now())
