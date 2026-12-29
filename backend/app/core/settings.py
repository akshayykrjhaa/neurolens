from functools import lru_cache

from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Runtime settings. Override with NEUROLENS_* variables or a .env file."""

    model_config = SettingsConfigDict(
        env_prefix="NEUROLENS_", env_file=("../.env", ".env"), extra="ignore"
    )

    cors_origins: list[str] = ["http://localhost:3000", "http://127.0.0.1:3000"]
    review_threshold: float = Field(default=0.8, ge=0, le=1)
    max_upload_mb: int = Field(default=10, gt=0)
    max_pixels: int = Field(default=40_000_000, gt=0)
    predictions_per_minute: int = Field(default=30, gt=0)


@lru_cache
def get_settings() -> Settings:
    return Settings()
