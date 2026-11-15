from sqlalchemy import select 
from sqlalchemy.orm import Session

from app.core.database import get_engine
from app.models import RentangUsia

def main() -> None:
    engine = get_engine()
    try : 
        with Session(engine) as session :
            statement = select(RentangUsia).order_by(RentangUsia.id_rentang_usia)
            rows = session.scalars(statement).all()
            
            if not rows: 
                print("Tabel rentang_usia belum berisi data")
                return 
            for row in rows : 
                if row.usia_akhir is None : 
                    keterangan_usia_akhir = "tidak ada batas usia"
                else: 
                    keterangan_usia_akhir = row.usia_akhir
                print(f"ID {row.id_rentang_usia} : {row.usia_awal} sampai {keterangan_usia_akhir}")
    finally:
        engine.dispose()

if __name__ == "__main__":
    main()