from functools import lru_cache
from pathlib import Path

from pydantic import AwareDatetime, PostgresDsn, SecretStr, field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

# Local runs read the repo-root .env.dev; in Docker the variables come from compose.
_ROOT_ENV = Path(__file__).resolve().parents[3] / ".env.dev"


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=_ROOT_ENV, extra="ignore")

    database_url: PostgresDsn
    # AwareDatetime rejects a naive APP_NOW instead of guessing its zone.
    app_now: AwareDatetime = "2026-11-11T15:00:00Z"  # type: ignore[assignment]
    # Signs sign-in tokens. No default, so a deployment can't run with a guessable key.
    secret_key: SecretStr
    # Browser origins allowed to call the API (the Next.js app).
    cors_origins: list[str] = ["http://localhost:3000"]

    @field_validator("database_url", mode="before")
    @classmethod
    def _use_psycopg_driver(cls, value: str) -> str:
        # .env keeps a plain postgresql:// URL so psql and other tools can use it as is.
        if isinstance(value, str) and value.startswith(("postgresql://", "postgres://")):
            return "postgresql+psycopg://" + value.split("://", 1)[1]
        return value

    @property
    def sqlalchemy_url(self) -> str:
        return str(self.database_url)

    @property
    def libpq_url(self) -> str:
        """Plain postgresql:// URL for psycopg used directly (the LISTEN connection)."""
        return self.sqlalchemy_url.replace("postgresql+psycopg://", "postgresql://", 1)


@lru_cache
def get_settings() -> Settings:
    return Settings()  # type: ignore[call-arg]
