from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.database import get_engine
from app.models.produk import Produk


def main() -> None:
    engine = get_engine()
    try:
        with Session(engine) as session:
            statement = select(Produk).order_by(Produk.id_produk)
            rows = session.scalars(statement).all()

            if not rows:
                print("Tabel produk belum berisi data.")
                return

            for produk in rows:
                rentang = produk.rentang_usia
                if rentang.usia_akhir is None:
                    keterangan_usia = f"{rentang.usia_awal} tahun ke atas"
                else:
                    keterangan_usia = f"{rentang.usia_awal}-{rentang.usia_akhir} tahun"

                print(
                    f"ID {produk.id_produk}: [{produk.sku}] {produk.nama_produk} "
                    f"Rp{produk.harga_jual} ({produk.status_produk}, {keterangan_usia})"
                )
    finally:
        engine.dispose()


if __name__ == "__main__":
    main()