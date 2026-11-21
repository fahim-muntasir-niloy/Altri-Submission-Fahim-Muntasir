from pydantic import BaseModel


class ErrorBody(BaseModel):
    code: str
    message: str


class ErrorResponse(BaseModel):
    """Every error response: {"error": {"code", "message"}}."""

    error: ErrorBody
