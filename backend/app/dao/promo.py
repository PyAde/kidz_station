from sqlalchemy import func, select 
from sqlalchemy.orm import Session

from app.models import Promo, TransaksiPromo

def daftar_promo(session: Session) -> list[Promo]:
    query = select(Promo).order_by(Promo.nama_promo, Promo.id_promo)
    return list(session.scalars(query))

def ambil_promo(session : Session, id_promo : int) -> Promo | None : 
    return session.get(Promo, id_promo)

def ambil_banyak_promo(session: Session, daftar_id: list[int]) -> list[Promo] : 
    id_unik = set(daftar_id)
    if not id_unik : 
        return []
    query = select(Promo).where(Promo.id_promo.in_(id_unik)).order_by(Promo.id_promo)
    return list(session.scalars(query))

def daftar_promo_dengan_pemakaian(session: Session) -> list[tuple[Promo, int]]: 
    
    jumlah = func.count(TransaksiPromo.id_transaksi)
    query = (
        select(Promo, jumlah)
        .outerjoin(TransaksiPromo, TransaksiPromo.id_promo == Promo.id_promo)
        .group_by(Promo.id_promo)
        .order_by(jumlah.desc(), Promo.nama_promo)
    )
    return [(promo, int(n)) for promo, n in session.execute(query)]