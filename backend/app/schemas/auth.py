from app.schemas.common import Id, RequestModel, ResponseModel
from app.schemas.teams import TeamOut
from app.schemas.users import UserOut


class LoginIn(RequestModel):
    user_id: Id


class LoginOut(ResponseModel):
    token: str
    user: UserOut


class MeOut(ResponseModel):
    user: UserOut
    teams: list[TeamOut]
