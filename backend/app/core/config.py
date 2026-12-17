from pathlib import Path
from typing import Optional
from pydantic_settings import BaseSettings, SettingsConfigDict

ROOT_DIR = Path(__file__).resolve().parents[3]
BACKEND_DIR = Path(__file__).resolve().parents[2]

class Settings(BaseSettings):
    PROJECT_NAME: str = "Business Decision Copilot"
    API_V1_STR: str = "/api/v1"
    ENVIRONMENT: str = "development"
    DEBUG: bool = True

    # API Keys & Models
    GEMINI_API_KEY: Optional[str] = None
    GEMINI_MODEL: str = "gemini-3.6-flash"

    # Storage directories (dynamically anchored to backend/data)
    DATA_RAW_DIR: str = str(BACKEND_DIR / "data" / "raw")
    DATA_PROCESSED_DIR: str = str(BACKEND_DIR / "data" / "processed")
    MODEL_ARTIFACTS_DIR: str = str(BACKEND_DIR / "data" / "models")

    # Database Configuration (PostgreSQL with SQLite local dev fallback)
    POSTGRES_SERVER: Optional[str] = None
    POSTGRES_PORT: Optional[int] = 5432
    POSTGRES_USER: Optional[str] = None
    POSTGRES_PASSWORD: Optional[str] = None
    POSTGRES_DB: Optional[str] = None
    DATABASE_URL: Optional[str] = None

    def get_database_url(self) -> str:
        """Returns PostgreSQL connection string if configured, otherwise falls back to local sqlite."""
        if self.DATABASE_URL:
            # Normalize postgres:// to postgresql+psycopg2:// if needed
            url = self.DATABASE_URL
            if url.startswith("postgres://"):
                url = url.replace("postgres://", "postgresql+psycopg2://", 1)
            elif url.startswith("postgresql://") and "+psycopg2" not in url:
                url = url.replace("postgresql://", "postgresql+psycopg2://", 1)
            return url
        if self.POSTGRES_SERVER and self.POSTGRES_USER and self.POSTGRES_DB:
            pwd = f":{self.POSTGRES_PASSWORD}" if self.POSTGRES_PASSWORD else ""
            port = f":{self.POSTGRES_PORT}" if self.POSTGRES_PORT else ":5432"
            return f"postgresql+psycopg2://{self.POSTGRES_USER}{pwd}@{self.POSTGRES_SERVER}{port}/{self.POSTGRES_DB}"
        # Local development fallback SQLite database
        local_db = Path(self.DATA_PROCESSED_DIR).parent / "copilot.db"
        return f"sqlite:///{local_db}"

    # Supports .env in project root, backend folder, or current working dir
    model_config = SettingsConfigDict(
        env_file=(str(ROOT_DIR / ".env"), str(BACKEND_DIR / ".env"), ".env"),
        env_file_encoding="utf-8",
        extra="allow"
    )

settings = Settings()
