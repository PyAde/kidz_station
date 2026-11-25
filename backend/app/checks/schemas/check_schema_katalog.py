"""Uji schema katalog publik terhadap data asli. Hanya membaca database.

Jalankan dari folder backend:
    python -m app.checks.schemas.check_schema_katalog
"""

from pydantic import ValidationError
from sqlalchemy.orm import Session

from app.core.database import get_engine
from app.dao.lokasi import daftar_toko_aktif
from app.dao.produk import daftar_produk_dijual, stok_per_toko, total_stok_toko
from app.schemas.lokasi import StokTokoOut, TokoOut
from app.schemas.produk import ProdukDasarOut, ProdukDetailOut, ProdukKatalogOut


def main() -> None:
    engine = get_engine()
    try:
        with Session(engine) as session:
            daftar = daftar_produk_dijual(session)
            if not daftar:
                print("Belum ada produk berstatus Dijual.")
                return

            p = daftar[0]

            # Tingkat 1: kolom yang langsung ada di objek ORM.
            dasar = ProdukDasarOut.model_validate(p)

            # Tingkat 2: tambah total stok dari semua toko aktif.
            stok_total = total_stok_toko(session, [p.id_produk])[p.id_produk]
            katalog = ProdukKatalogOut(**dasar.model_dump(), stok_tersedia=stok_total)

            # Tingkat 3: tambah stok per toko.
            # Baris stok_per_toko tidak membawa no_telepon, jadi data toko diambil
            # dari objek Lokasi (daftar_toko_aktif) dan dipasangkan lewat id_lokasi.
            toko_per_id = {lokasi.id_lokasi: lokasi for lokasi in daftar_toko_aktif(session)}
            rincian = [
                StokTokoOut(
                    **TokoOut.model_validate(toko_per_id[baris.id_lokasi]).model_dump(),
                    stok_tersedia=baris.stok_tersedia,
                )
                for baris in stok_per_toko(session, p.id_produk)
            ]
            detail = ProdukDetailOut(**katalog.model_dump(), stok_per_toko=rincian)

            print("=== Kartu katalog (ProdukKatalogOut) ===")
            print(katalog.model_dump_json(indent=2))
            print("\n=== Detail produk (ProdukDetailOut) ===")
            print(detail.model_dump_json(indent=2))

            print("\n=== Uji validasi: stok_tersedia='banyak' ===")
            try:
                ProdukKatalogOut(**dasar.model_dump(), stok_tersedia="banyak")
                print("Tidak ditolak (seharusnya ditolak).")
            except ValidationError as exc:
                for err in exc.errors():
                    print(f"Ditolak: {err['loc']} {err['msg']}")
    finally:
        engine.dispose()


if __name__ == "__main__":
    main()
