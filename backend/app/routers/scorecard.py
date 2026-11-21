from datetime import date

from fastapi import APIRouter, Response, status

from app.core import clock
from app.dependencies.access import TeamRead, TeamWrite
from app.dependencies.db import Session
from app.schemas.issues import IssueOut
from app.schemas.scorecard import CellOut, ScorecardOut, ScoreIn
from app.services import scorecard
from app.utils.errors import READ_ERRORS, WRITE_ERRORS, error_responses
from app.utils.params import PathId

router = APIRouter(prefix="/teams/{team_id}", tags=["scorecard"])


@router.get(
    "/scorecard",
    summary="Measurables by week for the last 13 weeks, including the current one",
    response_model=ScorecardOut,
    responses=READ_ERRORS,
)
async def get_scorecard(access: TeamRead, session: Session) -> ScorecardOut:
    return await scorecard.get_scorecard(session, access, clock.now())


@router.put(
    "/measurables/{measurable_id}/scores/{week_start}",
    summary="Set a week's score (last save wins)",
    response_model=CellOut,
    responses=WRITE_ERRORS,
)
async def put_score(
    access: TeamWrite, session: Session, measurable_id: PathId, week_start: date, body: ScoreIn
) -> CellOut:
    return await scorecard.set_score(
        session, access, measurable_id, week_start, body.value, clock.now()
    )


@router.delete(
    "/measurables/{measurable_id}/scores/{week_start}",
    summary="Clear a week's score",
    response_model=CellOut,
    responses=WRITE_ERRORS,
)
async def delete_score(
    access: TeamWrite, session: Session, measurable_id: PathId, week_start: date
) -> CellOut:
    return await scorecard.clear_score(session, access, measurable_id, week_start, clock.now())


@router.post(
    "/measurables/{measurable_id}/weeks/{week_start}/issue",
    summary="Make it an Issue: create one for an off-track cell, or return the unsolved one",
    response_model=IssueOut,
    status_code=status.HTTP_201_CREATED,
    responses={
        200: {"model": IssueOut, "description": "An unsolved Issue already existed"},
        **error_responses(401, 403, 404, 409, 422),
    },
)
async def make_it_an_issue(
    access: TeamWrite,
    session: Session,
    measurable_id: PathId,
    week_start: date,
    response: Response,
) -> IssueOut:
    issue, created = await scorecard.make_it_an_issue(
        session, access, measurable_id, week_start, clock.now()
    )
    if not created:
        response.status_code = status.HTTP_200_OK
    return issue
