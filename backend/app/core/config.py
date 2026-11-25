from functools import lru_cache
from pathlib import Path 

from pydantic import Field, SecretStr
from pydantic_settings import BaseSettings, SettingsConfigDict

BACKEND_DIR = Path(__file__).resolve().parents[2]


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=BACKEND_DIR / ".env",
        env_file_encoding="utf-8",
        extra="ignore",
        hide_input_in_errors=True,
    )
    db_host: str = Field(min_length=1)
    db_port: int = Field(ge=1, le=65535)
    db_user: str = Field(min_length=1)
    db_password: SecretStr = Field(min_length=1)
    db_name: str = Field(default="kidz_station", min_length=1)
    db_ca_cert: Path = Path("certs/ca.pem")
    db_pool_size: int = Field(default=2, ge=1)
    db_max_overflow: int = Field(default=0, ge=0)
    db_tls: bool = True
    secret_key: SecretStr | None = Field(default=None, min_length=32)
    cors_origins: list[str] = Field(
        default_factory= lambda : [
            "http://localhost:5173",
            "http://127.0.0.1:5173",
        ]
    )

@lru_cache
def get_settings() -> Settings:
    return Settings()  # type: ignore[call-arg]
