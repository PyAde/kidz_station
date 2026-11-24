from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.database import get_engine
from app.models import Promo


def tampilkan_nilai(promo: Promo) -> str:
    if promo.jenis_diskon == "persen":
        return f"{promo.nilai_diskon}%"
    return f"Rp{promo.nilai_diskon:,.2f}"


def main() -> None:
    engine = get_engine()
    try:
        with Session(engine) as session:
            daftar = session.scalars(select(Promo).order_by(Promo.id_promo)).all()

        if not daftar:
            print("Tabel promo belum berisi data.")
            return

        for promo in daftar:
            print(
                f"{promo.id_promo:>3}  {promo.nama_promo:<28} "
                f"{promo.jenis_diskon:<8} {tampilkan_nilai(promo)}"
            )
        print(f"\nJumlah promo: {len(daftar)}")
    finally:
        engine.dispose()


if __name__ == "__main__":
    main()