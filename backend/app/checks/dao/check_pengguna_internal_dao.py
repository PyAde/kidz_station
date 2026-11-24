

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.database import get_engine
from app.dao.pengguna_internal import (
    ambil_pengguna,
    ambil_pengguna_aktif,
    cari_by_nama_login,
)
from app.models import PenggunaInternal

ID_TIDAK_ADA = 9999
LOGIN_TIDAK_ADA = "tidak.ada.login"


def _nama_lokasi(pengguna: PenggunaInternal) -> str:
    if pengguna.lokasi is None:
        return "- (tanpa penempatan)"
    return f"{pengguna.lokasi.kode_lokasi} {pengguna.lokasi.nama_lokasi}"


def main() -> None:
    engine = get_engine()
    try:
        with Session(engine) as session:
            semua = list(
                session.scalars(
                    select(PenggunaInternal).order_by(PenggunaInternal.id_pengguna)
                )
            )
            if not semua:
                print("Tabel pengguna_internal belum berisi data.")
                return

          
            print("1. cari_by_nama_login (semua akun, termasuk nonaktif):")
            for p in semua:
                hasil = cari_by_nama_login(session, p.nama_login)
                if hasil is None:
                    print(f"  {p.nama_login:<15} -> None  [TIDAK SESUAI]")
                    continue
                status = "aktif" if hasil.status_jabatan else "nonaktif"
                hash_ada = "terisi" if hasil.password_hash else "KOSONG"
                cocok = "OK" if hasil.id_pengguna == p.id_pengguna else "TIDAK SESUAI"
                print(
                    f"  {p.nama_login:<15} -> id {hasil.id_pengguna:>3}, "
                    f"{hasil.peran_akses:<8} {status:<8} "
                    f"lokasi {_nama_lokasi(hasil)}, hash {hash_ada}  [{cocok}]"
                )

            hasil = cari_by_nama_login(session, LOGIN_TIDAK_ADA)
            print(f"  {LOGIN_TIDAK_ADA!r} -> {hasil}  (harapan: None)")

          
            contoh = semua[0].nama_login
            hasil = cari_by_nama_login(session, contoh.upper())
            print(
                f"  {contoh.upper()!r} -> "
                f"{'ketemu id ' + str(hasil.id_pengguna) if hasil else 'None'}"
                "  (menunjukkan collation server, bukan aturan aplikasi)"
            )


            print("\n2. ambil_pengguna vs ambil_pengguna_aktif:")
            for p in semua:
                umum = ambil_pengguna(session, p.id_pengguna)
                aktif = ambil_pengguna_aktif(session, p.id_pengguna)
                harapan_aktif = p.status_jabatan
                sesuai = (umum is not None) and ((aktif is not None) == harapan_aktif)
                print(
                    f"  id {p.id_pengguna:>3} ({p.nama_login:<12}) "
                    f"status={'aktif' if p.status_jabatan else 'nonaktif':<8} "
                    f"ambil_pengguna={'ada' if umum else 'None':<4} "
                    f"ambil_pengguna_aktif={'ada' if aktif else 'None':<4} "
                    f"[{'OK' if sesuai else 'TIDAK SESUAI'}]"
                )

            print(f"\n  id {ID_TIDAK_ADA}: ambil_pengguna={ambil_pengguna(session, ID_TIDAK_ADA)}, "
                  f"ambil_pengguna_aktif={ambil_pengguna_aktif(session, ID_TIDAK_ADA)}"
                  "  (harapan: None, None)")

            jumlah_nonaktif = sum(1 for p in semua if not p.status_jabatan)
            if jumlah_nonaktif == 0:
                print(
                    "\nCatatan: belum ada akun nonaktif, jadi penyaringan "
                    "ambil_pengguna_aktif belum benar-benar teruji."
                )
    finally:
        engine.dispose()


if __name__ == "__main__":
    main()
