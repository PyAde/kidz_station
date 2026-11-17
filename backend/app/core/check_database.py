from sqlalchemy import text

from app.core.database import get_engine


def main() -> None:
    engine = get_engine()

    with engine.connect() as connection:
        hasil = connection.scalar(text("SELECT 1"))
        database = connection.scalar(text("SELECT DATABASE()"))

        jumlah_tabel = connection.scalar(
            text(
                """
                SELECT COUNT(*)
                FROM information_schema.tables
                WHERE table_schema = DATABASE()
                  AND table_type = 'BASE TABLE'
                """
            )
        )

        tls = connection.execute(
            text("SHOW SESSION STATUS LIKE 'Ssl_cipher'")
        ).first()

        print(f"Tes koneksi: {hasil}")
        print(f"Database: {database}")
        print(f"Jumlah tabel: {jumlah_tabel}")
        print(f"TLS: {'aktif' if tls and tls[1] else 'tidak aktif'}")


if __name__ == "__main__":
    main()