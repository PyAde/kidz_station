from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.database import get_engine
from app.core.telepon import normalisasi_telepon
from app.models import Pelanggan


def main() -> None:
    engine = get_engine()
    try:
        with Session(engine) as session:
            daftar = session.scalars(
                select(Pelanggan).order_by(Pelanggan.id_pelanggan)
            ).all()

        if not daftar:
            print("Tabel pelanggan belum berisi data.")
            return

        bermasalah = 0
        for p in daftar:
            try:
                rapi = normalisasi_telepon(p.no_telepon)
            except ValueError:
                status = "FORMAT SALAH"
                bermasalah += 1
            else:
                if rapi == p.no_telepon:
                    status = "OK"
                else:
                    status = f"PERLU DIRAPIKAN -> {rapi}"
                    bermasalah += 1

            print(
                f"{p.id_pelanggan:>3}  {p.nomor_member:<10} "
                f"{p.nama_pelanggan:<22} {p.no_telepon:<15} {status}"
            )

        print()
        print(f"Jumlah member: {len(daftar)}")
        if bermasalah:
            print(f"Nomor yang perlu diperbaiki: {bermasalah}")
        else:
            print("Semua nomor telepon sudah sesuai format 08.")
    finally:
        engine.dispose()


if __name__ == "__main__":
    main()
