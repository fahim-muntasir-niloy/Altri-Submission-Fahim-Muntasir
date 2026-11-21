"""App assembly only: lifespan, middleware, error handlers, routers. No routes here."""

from collections.abc import AsyncGenerator
from contextlib import asynccontextmanager

from fastapi import FastAPI

from app.core.db import create_engine, create_sessionmaker
from app.routers import health


@asynccontextmanager
async def lifespan(app: FastAPI) -> AsyncGenerator[None]:
    engine = create_engine()
    app.state.sessionmaker = create_sessionmaker(engine)
    yield
    await engine.dispose()


app = FastAPI(title="ALTRI Submission FAHIM MUNTASIR", version="0.1.0", lifespan=lifespan)
app.include_router(health.router)
