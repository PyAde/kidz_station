from datetime import datetime, timedelta, timezone

import jwt

from app.core.config import get_settings

ALGORITMA = "HS256"
MASA_BERLAKU = timedelta(hours=8)   

class TokenTidakSah(Exception):
    pass


def _kunci() -> str:
    kunci = get_settings().secret_key
    if kunci is None:
        raise RuntimeError("SECRET_KEY belum diisi di .env")
    return kunci.get_secret_value()


def buat_token(id_pengguna: int, peran_akses: str) -> str:
    sekarang = datetime.now(timezone.utc)
    payload = {
        "sub": str(id_pengguna),   
        "peran": peran_akses,
        "iat": sekarang,
        "exp": sekarang + MASA_BERLAKU,
    }
    return jwt.encode(payload, _kunci(), algorithm=ALGORITMA)


def baca_token(token: str) -> dict:
    try:
        return jwt.decode(token, _kunci(), algorithms=[ALGORITMA])
    except jwt.InvalidTokenError as e:
        raise TokenTidakSah() from e
