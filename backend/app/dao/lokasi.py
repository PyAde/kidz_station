from sqlalchemy import select 
from sqlalchemy.orm import Session 

from app.models import Lokasi

def daftar_toko_aktif(session:Session) -> list[Lokasi]: 
    
    query = (
        select(Lokasi).where(Lokasi.jenis_lokasi == "Toko", Lokasi.aktif.is_(True))
        .order_by(Lokasi.kode_lokasi)
    )
    return list(session.scalars(query))

def ambil_lokasi(session:Session, id_lokasi : int) -> Lokasi | None:
    return session.get(Lokasi, id_lokasi)
def ambil_toko_aktif(session: Session, id_lokasi: int) -> Lokasi | None : 
    
    query = (
        select(Lokasi).where(
            Lokasi.id_lokasi == id_lokasi, 
            Lokasi.jenis_lokasi == "Toko", 
            Lokasi.aktif.is_(True),
        )
    )
    return session.scalar(query)