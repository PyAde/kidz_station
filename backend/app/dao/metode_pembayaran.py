from sqlalchemy import select 
from sqlalchemy.orm import Session

from app.models import MetodePembayaran

def daftar_metode(session:Session) -> list[MetodePembayaran]:
    query = select(MetodePembayaran).order_by(MetodePembayaran.id_metode_pembayaran)
    return list(session.scalars(query))

def ambil_metode(session: Session, id_metode_pembayaran : int) -> MetodePembayaran | None:
    return session.get(MetodePembayaran, id_metode_pembayaran)