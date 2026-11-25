from sqlalchemy.orm import Session

from app.core.database import get_engine
from app.models import RentangUsia
from app.dao.rentang_usia import daftar_rentang_usia, rentang_yang_memuat


def label(r: RentangUsia) -> str:
    akhir = r.usia_akhir if r.usia_akhir is not None else "tidak ada batas"
    return f"{r.usia_awal}-{akhir}"


def main() -> None:
    engine = get_engine()
    try:
        with Session(engine) as session:
            print("Semua rentang usia:")
            for r in daftar_rentang_usia(session):
                print(f"  id {r.id_rentang_usia:>2}: {label(r)}")

            for umur in (2, 4, 10, 13, 40):
                cocok = rentang_yang_memuat(session, umur)
                teks = ", ".join(label(r) for r in cocok) or "tidak ada"
                print(f"\nUmur {umur:>2} masuk rentang: {teks}")
    finally:
        engine.dispose()


if __name__ == "__main__":
    main()