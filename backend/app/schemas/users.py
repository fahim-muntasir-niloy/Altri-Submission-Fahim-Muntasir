from app.schemas.common import ResponseModel, Role


class UserRef(ResponseModel):
    id: str
    name: str


class UserOut(UserRef):
    role: Role
