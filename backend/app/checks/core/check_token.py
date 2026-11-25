"""Cek app/core/token.py (tanpa database).

python -m app.checks.core.check_token
"""
from datetime import datetime, timedelta, timezone

import jwt

from app.core.token import ALGORITMA, TokenTidakSah, _kunci, baca_token, buat_token


def ditolak(token: str) -> bool:
    try:
        baca_token(token)
        return False
    except TokenTidakSah:
        return True


def main() -> None:
    token = buat_token(2, "karyawan")
    isi = baca_token(token)
    print("isi terbaca             :", isi["sub"] == "2" and isi["peran"] == "karyawan")

    besok = datetime.now(timezone.utc) + timedelta(hours=1)
    palsu = jwt.encode({"sub": "1", "peran": "owner", "exp": besok}, "kunci-tebakan", algorithm="HS256")
    print("kunci salah ditolak     :", ditolak(palsu))

    header, _, tanda = token.split(".")
    _, payload_owner, _ = palsu.split(".")
    print("payload diubah ditolak  :", ditolak(f"{header}.{payload_owner}.{tanda}"))

    kemarin = datetime.now(timezone.utc) - timedelta(seconds=1)
    basi = jwt.encode({"sub": "2", "peran": "karyawan", "exp": kemarin}, _kunci(), algorithm=ALGORITMA)
    print("kedaluwarsa ditolak     :", ditolak(basi))


if __name__ == "__main__":
    main()