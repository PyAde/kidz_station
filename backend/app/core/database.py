from functools import lru_cache
import ssl

from sqlalchemy import create_engine
from sqlalchemy.engine import Engine, URL

from app.core.config import BACKEND_DIR, get_settings


@lru_cache
def get_engine() -> Engine:
    settings = get_settings()

    url = URL.create(
        drivername="mysql+pymysql",
        username=settings.db_user,
        password=settings.db_password.get_secret_value(),
        host=settings.db_host,
        port=settings.db_port,
        database=settings.db_name,
        query={"charset": "utf8mb4"},
    )

    if settings.db_tls:
        ca_path = settings.db_ca_cert

        if not ca_path.is_absolute():
            ca_path = BACKEND_DIR / ca_path

        if not ca_path.is_file():
            raise FileNotFoundError(
                f"Sertifikat CA tidak ditemukan: {ca_path}"
            )

        tls_context = ssl.create_default_context(
            cafile=str(ca_path)
        )

        return create_engine(
            url,
            pool_pre_ping=True,
            pool_recycle=1800,
            pool_size=settings.db_pool_size,
            max_overflow=settings.db_max_overflow,
            connect_args={
                "ssl": tls_context,
                "connect_timeout": 10,
                "read_timeout": 10,
                "write_timeout": 10,
            },
        )

    return create_engine(
        url,
        pool_pre_ping=True,
        pool_recycle=1800,
        pool_size=settings.db_pool_size,
        max_overflow=settings.db_max_overflow,
        connect_args={
            "ssl_disabled": True,
            "connect_timeout": 10,
            "read_timeout": 10,
            "write_timeout": 10,
        },
    )