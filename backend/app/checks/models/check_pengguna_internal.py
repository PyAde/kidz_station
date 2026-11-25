

from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from app.core.database import get_engine
from app.models import PenggunaInternal


def main() -> None:
    engine = get_engine()
    try:
        with Session(engine) as session:
            statement = (
                select(PenggunaInternal)
                .options(selectinload(PenggunaInternal.lokasi))
                .order_by(PenggunaInternal.id_pengguna)
            )
            rows = session.scalars(statement).all()

            if not rows:
                print("Tabel pengguna_internal belum berisi data.")
                return

            for pengguna in rows:
                status = "aktif" if pengguna.status_jabatan else "nonaktif"
                lokasi = (
                    pengguna.lokasi.nama_lokasi
                    if pengguna.lokasi is not None
                    else "- (semua lokasi)"
                )
                print(
                    f"ID {pengguna.id_pengguna}: {pengguna.nama_login} "
                    f"({pengguna.nama_lengkap}, {pengguna.jabatan}) "
                    f"peran={pengguna.peran_akses}, status={status}, lokasi={lokasi}"
                )
    finally:
        engine.dispose()


if __name__ == "__main__":
    main()
