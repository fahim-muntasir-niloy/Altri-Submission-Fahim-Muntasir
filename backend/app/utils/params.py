"""Path parameter types shared by routers."""

from typing import Annotated

from fastapi import Path

PathId = Annotated[str, Path(min_length=1, max_length=64)]
