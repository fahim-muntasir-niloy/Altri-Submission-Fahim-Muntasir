from fastapi import APIRouter, status

from app.core import clock
from app.dependencies.access import TeamRead, TeamWrite
from app.dependencies.db import Session
from app.schemas.meetings import MeetingOut, MeetingSummaryOut, RatingIn, SectionIn
from app.services import meetings
from app.utils.errors import READ_ERRORS, error_responses
from app.utils.params import PathId

router = APIRouter(prefix="/teams/{team_id}/meetings", tags=["meetings"])

STATE_CHANGE_ERRORS = error_responses(401, 403, 404, 409, 422)


@router.post(
    "",
    summary="Start the team's meeting; the caller becomes facilitator",
    response_model=MeetingOut,
    status_code=status.HTTP_201_CREATED,
    responses=error_responses(401, 403, 404, 409),
)
async def start_meeting(access: TeamWrite, session: Session) -> MeetingOut:
    return await meetings.start(session, access, clock.now(), clock.real_now())


@router.get(
    "/active",
    summary="The team's running meeting",
    response_model=MeetingOut,
    responses=READ_ERRORS,
)
async def active_meeting(access: TeamRead, session: Session) -> MeetingOut:
    return await meetings.get_active(session, access, clock.now(), clock.real_now())


@router.get(
    "/{meeting_id}",
    summary="A meeting's current state",
    response_model=MeetingOut,
    responses=READ_ERRORS,
)
async def get_meeting(access: TeamRead, session: Session, meeting_id: PathId) -> MeetingOut:
    return await meetings.get_meeting(session, access, meeting_id, clock.now(), clock.real_now())


@router.post(
    "/{meeting_id}/attendees",
    summary="Join a running meeting (anyone who can read the team)",
    response_model=MeetingOut,
    responses=error_responses(401, 403, 404, 409),
)
async def join_meeting(access: TeamRead, session: Session, meeting_id: PathId) -> MeetingOut:
    return await meetings.join(session, access, meeting_id, clock.now(), clock.real_now())


@router.patch(
    "/{meeting_id}",
    summary="Move to a section (facilitator only)",
    response_model=MeetingOut,
    responses=STATE_CHANGE_ERRORS,
)
async def set_section(
    access: TeamWrite, session: Session, meeting_id: PathId, body: SectionIn
) -> MeetingOut:
    return await meetings.set_section(
        session, access, meeting_id, body.section, clock.now(), clock.real_now()
    )


@router.put(
    "/{meeting_id}/ratings/me",
    summary="Rate the meeting 1-10 in Conclude (attending Admins and Team Members)",
    response_model=MeetingOut,
    responses=STATE_CHANGE_ERRORS,
)
async def rate_meeting(
    access: TeamWrite, session: Session, meeting_id: PathId, body: RatingIn
) -> MeetingOut:
    return await meetings.rate(
        session, access, meeting_id, body.rating, clock.now(), clock.real_now()
    )


@router.post(
    "/{meeting_id}/wrap-up",
    summary="Start ending: move to Conclude and ask attendees to rate (facilitator only)",
    response_model=MeetingOut,
    responses=error_responses(401, 403, 404, 409),
)
async def start_wrap_up(access: TeamWrite, session: Session, meeting_id: PathId) -> MeetingOut:
    return await meetings.set_wrap_up(
        session, access, meeting_id, True, clock.now(), clock.real_now()
    )


@router.delete(
    "/{meeting_id}/wrap-up",
    summary="Go back to the meeting instead of ending it (facilitator only)",
    response_model=MeetingOut,
    responses=error_responses(401, 403, 404, 409),
)
async def cancel_wrap_up(access: TeamWrite, session: Session, meeting_id: PathId) -> MeetingOut:
    return await meetings.set_wrap_up(
        session, access, meeting_id, False, clock.now(), clock.real_now()
    )


@router.post(
    "/{meeting_id}/end",
    summary="End the meeting (facilitator only) and record its summary",
    response_model=MeetingOut,
    responses=error_responses(401, 403, 404, 409),
)
async def end_meeting(access: TeamWrite, session: Session, meeting_id: PathId) -> MeetingOut:
    return await meetings.end(session, access, meeting_id, clock.now(), clock.real_now())


@router.get(
    "/{meeting_id}/summary",
    summary="An ended meeting's summary, as recorded when it ended",
    response_model=MeetingSummaryOut,
    responses=error_responses(401, 403, 404, 409),
)
async def meeting_summary(
    access: TeamRead, session: Session, meeting_id: PathId
) -> MeetingSummaryOut:
    return await meetings.summary(session, access, meeting_id)
