"""Pengecekan service login (app/services/auth.py).

Jalankan dari folder backend:

    python -m app.checks.services.check_auth            # hanya membaca
    python -m app.checks.services.check_auth --uji-login

Mode bawaan hanya membaca. Flag --uji-login memasang hash argon2 sementara pada
satu akun, menguji login berhasil, password salah, dan akun nonaktif, lalu
selalu rollback sehingga data tidak berubah. Password dan hash tidak dicetak.
"""

import sys

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.database import get_engine
from app.core.keamanan import buat_hash_password
from app.models import PenggunaInternal
from app.services.auth import AkunNonaktif, LoginGagal, autentikasi, profil


def _hasil(label: str, fungsi, harapan: type[Exception] | None) -> None:
    try:
        pengguna = fungsi()
        didapat = f"berhasil ({pengguna.nama_login})"
        ok = harapan is None
    except (LoginGagal, AkunNonaktif) as e:
        didapat = type(e).__name__
        ok = harapan is type(e)
    nama_harapan = "berhasil" if harapan is None else harapan.__name__
    print(f"{'OK ' if ok else 'BEDA'} {label:<38} harapan={nama_harapan:<12} didapat={didapat}")


def cek_baca(session: Session) -> None:
    print("== Mode baca")
    _hasil("login tidak dikenal", lambda: autentikasi(session, "tidak.ada.9999", "apa-saja"), LoginGagal)

    contoh = session.scalar(select(PenggunaInternal).order_by(PenggunaInternal.id_pengguna))
    if contoh is None:
        print("     tabel pengguna_internal kosong; lewati cek akun dikenal")
        return
    _hasil(
        f"{contoh.nama_login} + password salah",
        lambda: autentikasi(session, contoh.nama_login, "pasti-salah-123"),
        LoginGagal,
    )
    _hasil(
        "nama login dengan spasi di tepi",
        lambda: autentikasi(session, f"  {contoh.nama_login}  ", "pasti-salah-123"),
        LoginGagal,
    )

    data = profil(contoh).model_dump()
    print(f"{'OK ' if 'password_hash' not in data else 'BEDA'} profil tanpa password_hash        field={sorted(data)}")


def cek_login(session: Session) -> None:
    print("== Mode --uji-login (selalu rollback)")
    contoh = session.scalar(select(PenggunaInternal).order_by(PenggunaInternal.id_pengguna))
    if contoh is None:
        print("     tabel pengguna_internal kosong; tidak ada yang diuji")
        return

    password_uji = "uji-login-sementara-123"
    try:
        contoh.password_hash = buat_hash_password(password_uji)
        contoh.status_jabatan = True
        session.flush()

        _hasil(f"{contoh.nama_login} + password benar", lambda: autentikasi(session, contoh.nama_login, password_uji), None)
        _hasil(f"{contoh.nama_login} + password salah", lambda: autentikasi(session, contoh.nama_login, "salah"), LoginGagal)

        contoh.status_jabatan = False
        session.flush()
        _hasil("akun nonaktif + password benar", lambda: autentikasi(session, contoh.nama_login, password_uji), AkunNonaktif)
        _hasil("akun nonaktif + password salah", lambda: autentikasi(session, contoh.nama_login, "salah"), LoginGagal)
    finally:
        session.rollback()
        print("     rollback selesai; data pengguna tidak berubah")


def main() -> None:
    with Session(get_engine()) as session:
        cek_baca(session)
        if "--uji-login" in sys.argv:
            session.rollback()
            cek_login(session)


if __name__ == "__main__":
    main()
