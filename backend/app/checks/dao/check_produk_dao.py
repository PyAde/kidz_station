from sqlalchemy.orm import Session

from app.core.database import get_engine
from app.dao.produk import (
    ambil_produk_dijual,
    daftar_produk_dijual,
    stok_per_toko,
    total_stok_toko,
)


def main() -> None:
    engine = get_engine()
    try:
        with Session(engine) as session:
            daftar = daftar_produk_dijual(session)
            if not daftar:
                print("Belum ada produk berstatus Dijual.")
                return

            stok = total_stok_toko(session, [p.id_produk for p in daftar])
            print("Katalog (produk Dijual, stok dari toko aktif):")
            for p in daftar:
                ru = p.rentang_usia
                usia = (
                    f"{ru.usia_awal}+"
                    if ru.usia_akhir is None
                    else f"{ru.usia_awal}-{ru.usia_akhir}"
                )
                tersedia = stok.get(p.id_produk, 0)
                keterangan = "habis di toko" if tersedia == 0 else f"{tersedia} unit"
                print(
                    f"{p.id_produk:>3}  {p.nama_produk[:30]:<30} {p.merek[:12]:<12} "
                    f"Rp{p.harga_jual:>12,.2f}  usia {usia:<12} {keterangan}"
                )

            pertama = daftar[0]
            print(f"\nStok per toko untuk '{pertama.nama_produk}':")
            for baris in stok_per_toko(session, pertama.id_produk):
                print(
                    f"  {baris.kode_lokasi:<6} {baris.nama_lokasi:<30} "
                    f"{baris.stok_tersedia} unit"
                )

            print("\nProduk id 9999:", ambil_produk_dijual(session, 9999))
    finally:
        engine.dispose()


if __name__ == "__main__":
    main()