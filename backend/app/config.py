import os
from pathlib import Path
from pydantic_settings import BaseSettings, SettingsConfigDict

# Base directory paths
BASE_DIR = Path(__file__).resolve().parent.parent
WORKSPACE_ROOT = BASE_DIR.parent

class Settings(BaseSettings):
    DATABASE_URL: str = "mysql+pymysql://root:12345678@localhost:3306/f1_stats"
    FASTF1_CACHE_DIR: str = ".cache/fastf1"
    APP_PORT: int = 8000
    GEMINI_API_KEY: str | None = None

    model_config = SettingsConfigDict(
        env_file=(
            str(WORKSPACE_ROOT / ".env"),
            str(BASE_DIR / ".env"),
            ".env",
        ),
        env_file_encoding="utf-8",
        extra="ignore",
    )

settings = Settings()
