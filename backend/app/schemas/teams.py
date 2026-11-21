from pydantic import Field

from app.schemas.common import ResponseModel
from app.schemas.users import UserOut


class TeamOut(ResponseModel):
    id: str
    name: str


class MemberOut(UserOut):
    can_own: bool = Field(description="Admins and Team Members can own To-Dos; Observers can't")
