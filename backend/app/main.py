"""App assembly only: lifespan, middleware, error handlers, routers. No routes here."""

import asyncio
from collections.abc import AsyncGenerator
from contextlib import asynccontextmanager, suppress

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import HTMLResponse
from scalar_fastapi import get_scalar_api_reference

from app.core.config import get_settings
from app.core.db import create_engine, create_sessionmaker
from app.realtime.hub import Hub
from app.realtime.listener import listen
from app.routers import (
    auth,
    health,
    issues,
    meeting_socket,
    meetings,
    rocks,
    scorecard,
    teams,
    todos,
)
from app.utils.errors import install_error_handlers


@asynccontextmanager
async def lifespan(app: FastAPI) -> AsyncGenerator[None]:
    engine = create_engine()
    app.state.sessionmaker = create_sessionmaker(engine)
    app.state.hub = Hub(app.state.sessionmaker)
    listener = asyncio.create_task(listen(app.state.hub))
    yield
    listener.cancel()
    with suppress(asyncio.CancelledError):
        await listener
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

for router in (health, auth, teams, scorecard, issues, todos, rocks, meetings, meeting_socket):
    app.include_router(router.router)


@app.get("/docs", include_in_schema=False)
async def scalar_html() -> HTMLResponse:
    return get_scalar_api_reference(openapi_url=app.openapi_url, title=app.title)
