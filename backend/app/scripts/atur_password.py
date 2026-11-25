"""Atur password satu akun internal (MENGUBAH DATA).

Jalankan dari folder backend:
    python -m app.scripts.atur_password <nama_login>            # uji coba, di-rollback
    python -m app.scripts.atur_password <nama_login> --simpan   # disimpan permanen

Password diketik lewat getpass, jadi tidak tampil di layar dan tidak masuk
riwayat terminal. Password maupun hash tidak pernah dicetak.
"""

import argparse
from getpass import getpass

from sqlalchemy.orm import Session

from app.core.database import get_engine
from app.core.keamanan import buat_hash_password, cocokkan_password
from app.dao.pengguna_internal import cari_by_nama_login

PANJANG_MINIMUM = 8


def minta_password() -> str:
    while True:
        pertama = getpass("Password baru  : ")
        kedua = getpass("Ulangi password: ")
        if pertama != kedua:
            print("Tidak sama, ulangi.")
        elif len(pertama) < PANJANG_MINIMUM:
            print(f"Minimal {PANJANG_MINIMUM} karakter.")
        else:
            return pertama


def main() -> None:
    parser = argparse.ArgumentParser(description="Atur password satu akun internal.")
    parser.add_argument("nama_login")
    parser.add_argument(
        "--simpan", action="store_true", help="commit permanen; tanpa flag ini selalu rollback"
    )
    args = parser.parse_args()

    with Session(get_engine()) as session:
        pengguna = cari_by_nama_login(session, args.nama_login.strip())
        if pengguna is None:
            print(f"Akun '{args.nama_login}' tidak ditemukan.")
            return

        status = "aktif" if pengguna.status_jabatan else "NONAKTIF"
        print(f"Akun: {pengguna.nama_login} ({pengguna.peran_akses}, {status})")
        password = minta_password()

        pengguna.password_hash = buat_hash_password(password)
        session.flush()  # UPDATE dikirim ke database, tetapi belum permanen

        # Pemeriksaan eksplisit (bukan assert, karena assert hilang bila Python
        # dijalankan dengan -O).
        if not cocokkan_password(password, pengguna.password_hash) or cocokkan_password(
            password + "x", pengguna.password_hash
        ):
            session.rollback()
            print("Verifikasi hash gagal; data dikembalikan (rollback).")
            return

        if args.simpan:
            session.commit()
            print("Password tersimpan.")
        else:
            session.rollback()
            print(
                "Uji coba berhasil, data dikembalikan (rollback). "
                "Tambahkan --simpan untuk menyimpan."
            )


if __name__ == "__main__":
    main()
