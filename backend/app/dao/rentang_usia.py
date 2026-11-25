from sqlalchemy import or_,  select
from sqlalchemy.orm import Session

from app.models import RentangUsia 

def daftar_rentang_usia(session: Session) -> list[RentangUsia]:
    query = (
        select(RentangUsia).order_by(
            RentangUsia.usia_awal, RentangUsia.id_rentang_usia
        )
    )
    return list(session.scalars(query).all())

def rentang_yang_memuat(session: Session, umur: int) -> list[RentangUsia]: 
    query = (
        select(RentangUsia).where(
            RentangUsia.usia_awal <= umur, or_(RentangUsia.usia_akhir.is_(None), RentangUsia.usia_akhir >= umur),
        ).order_by(RentangUsia.usia_awal)
    )
    return list(session.scalars(query).all())
