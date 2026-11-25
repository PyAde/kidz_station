from sqlalchemy import select 
from sqlalchemy.orm import Session

from app.core.database import get_engine
from app.models import MetodePembayaran

def main() -> None: 
    engine = get_engine()
    try : 
        with Session(engine) as session:
            statement = select(MetodePembayaran).order_by(
                MetodePembayaran.id_metode_pembayaran
            )
            rows = session.scalars(statement).all()
            
            if not rows : 
                print("Tabel metode_pembayaran belum berisi data")
                return 
            for row in rows :
                print(f"ID {row.id_metode_pembayaran} : {row.nama_metode}")
    finally: 
        engine.dispose()
        
if __name__ == "__main__":
    main()