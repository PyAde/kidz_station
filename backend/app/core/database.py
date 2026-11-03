from functools import lru_cache
from pathlib import Path
import ssl

from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict
from sqlalchemy import create_engine
from sqlalchemy.engine import Engine, make_url
from sqlalchemy.orm import Session


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=Path(__file__).resolve().parents[2] / '.env', extra='ignore')
    database_url: str = ''
    database_tls: bool = True
    aiven_ca_cert: str = ''
    db_pool_size: int = Field(default=2, ge=1)
    db_max_overflow: int = Field(default=0, ge=0)
    cors_origins: str = 'http://localhost:5173,http://127.0.0.1:5173'


@lru_cache
def get_settings() -> Settings:
    return Settings()


@lru_cache
def get_engine() -> Engine:
    settings = get_settings()
    if not settings.database_url:
        raise ValueError('DATABASE_URL belum dikonfigurasi')
    url = make_url(settings.database_url)
    if url.drivername != 'mysql+pymysql':
        raise ValueError('DATABASE_URL harus menggunakan mysql+pymysql')
    if url.query.get('charset') != 'utf8mb4':
        raise ValueError('DATABASE_URL harus menggunakan charset=utf8mb4')
    if any(key.lower().startswith('ssl') for key in url.query):
        raise ValueError('Konfigurasi TLS harus melalui DATABASE_TLS dan AIVEN_CA_CERT')
    connect_args: dict[str, object] = {'connect_timeout': 10}
    if settings.database_tls:
        if not settings.aiven_ca_cert:
            raise ValueError('AIVEN_CA_CERT wajib diisi ketika DATABASE_TLS aktif')
        connect_args['ssl'] = ssl.create_default_context(cadata=settings.aiven_ca_cert)
    return create_engine(
        url, pool_pre_ping=True, pool_recycle=1800,
        pool_size=settings.db_pool_size, max_overflow=settings.db_max_overflow,
        connect_args=connect_args,
    )


def get_session():
    """Satu session sinkron per request; transaksi dikendalikan service."""
    with Session(get_engine()) as session:
        yield session
