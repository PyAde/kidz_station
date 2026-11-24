from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.database import get_engine
from app.dao.lokasi import ambil_lokasi, ambil_toko_aktif, daftar_toko_aktif
from app.models import Lokasi


def main() -> None:
    engine = get_engine()
    try:
        with Session(engine) as session:

            semua = list(session.scalars(select(Lokasi).order_by(Lokasi.kode_lokasi)))
            if not semua:
                print("Tabel lokasi belum berisi data.")
                return

            print("Semua lokasi di database:")
            for lokasi in semua:
                status = "aktif" if lokasi.aktif else "nonaktif"
                print(
                    f"  {lokasi.id_lokasi:>3}  {lokasi.kode_lokasi:<6} "
                    f"{lokasi.nama_lokasi:<30} {lokasi.jenis_lokasi:<7} {status}"
                )

            toko = daftar_toko_aktif(session)
            print(f"\nToko aktif untuk halaman publik ({len(toko)} toko):")
            for lokasi in toko:
                telepon = lokasi.no_telepon or "-"
                print(f"  {lokasi.kode_lokasi:<6} {lokasi.nama_lokasi:<30} telp {telepon}")
                print(f"         {lokasi.alamat_lokasi}")


            print("\nPerbandingan ambil_lokasi vs ambil_toko_aktif:")
            for lokasi in semua:
                umum = ambil_lokasi(session, lokasi.id_lokasi)
                publik = ambil_toko_aktif(session, lokasi.id_lokasi)
                print(
                    f"  id {lokasi.id_lokasi:>3} ({lokasi.kode_lokasi}): "
                    f"ambil_lokasi={'ada' if umum else 'None'}, "
                    f"ambil_toko_aktif={'ada' if publik else 'None'}"
                )


            print("\nLokasi id 9999:", ambil_toko_aktif(session, 9999))
    finally:
        engine.dispose()


if __name__ == "__main__":
    main()
