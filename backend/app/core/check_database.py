from sqlalchemy import text

from app.core.database import get_engine


def main() -> None:
    engine = get_engine()

    try:
        with engine.connect() as connection:

            test = connection.execute(
                text("SELECT 1")
            ).scalar_one()

            database = connection.execute(
                text("SELECT DATABASE()")
            ).scalar_one()

            jumlah_tabel = connection.execute(
                text(
                    "SELECT COUNT(*) "
                    "FROM information_schema.tables "
                    "WHERE table_schema = DATABASE() "
                    "AND table_type = 'BASE TABLE'"
                )
            ).scalar_one()

            cipher = connection.exec_driver_sql(
                "SHOW SESSION STATUS LIKE 'Ssl_cipher'"
            ).one()[1]

            if not cipher:
                raise RuntimeError(
                    "Koneksi database tidak menggunakan TLS."
                )

            print(f"Tes koneksi: {test}")
            print(f"Database: {database}")
            print(f"Jumlah tabel: {jumlah_tabel}")
            print("TLS: aktif")

    finally:
        engine.dispose()


if __name__ == "__main__":
    main()