from sqlalchemy import select 
from sqlalchemy.orm import Session

from app.models.pelanggan import Pelanggan

def ambil_pelanggan(session: Session, id_pelanggan:int) -> Pelanggan | None:
    return session.get(Pelanggan, id_pelanggan)

def cari_by_nomor_member(session: Session, nomor_member: str) -> Pelanggan | None:
    query = select(Pelanggan).where(Pelanggan.nomor_member == nomor_member)
    return session.scalar(query)

def cari_by_telepon(session : Session, no_telepon: str) -> Pelanggan | None: 
    query = select(Pelanggan).where(Pelanggan.no_telepon == no_telepon)
    return session.scalar(query)    

def tambah_pelanggan(session : Session , pelanggan : Pelanggan) -> Pelanggan: 
    session.add(pelanggan)
    session.flush()
    return pelanggan
