"""App assembly only: lifespan, middleware, error handlers, routers. No routes here."""

from collections.abc import AsyncGenerator
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.core.config import get_settings
from app.core.db import create_engine, create_sessionmaker
from app.routers import auth, health, issues, meetings, rocks, scorecard, teams, todos
from app.utils.errors import install_error_handlers


@asynccontextmanager
async def lifespan(app: FastAPI) -> AsyncGenerator[None]:
    engine = create_engine()
    app.state.sessionmaker = create_sessionmaker(engine)
    yield
    await engine.dispose()


app = FastAPI(
    title="ALTRI SUBMISSION FAHIM MUNTASIR",
    version="0.1.0",
    lifespan=lifespan,
    docs_url=None,
    redoc_url=None,
)
app.add_middleware(
    CORSMiddleware,
    allow_origins=get_settings().cors_origins,
    allow_methods=["*"],
    allow_headers=["Authorization", "Content-Type"],
)
install_error_handlers(app)

for router in (health, auth, teams, scorecard, issues, todos, rocks, meetings):
    app.include_router(router.router)
