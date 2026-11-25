from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from app.models import PenggunaInternal

def cari_by_nama_login (session:Session, nama_login: str) -> PenggunaInternal | None: 
    query = (
        select(PenggunaInternal).options(selectinload(PenggunaInternal.lokasi))
        .where(PenggunaInternal.nama_login == nama_login)
    )
    return session.scalar(query)

def ambil_pengguna(session : Session, id_pengguna: int) -> PenggunaInternal | None: 
    return session.get(PenggunaInternal, id_pengguna)

def ambil_pengguna_aktif(session: Session, id_pengguna:int) -> PenggunaInternal | None: 
    query = (
        select(PenggunaInternal).options(selectinload(PenggunaInternal.lokasi))
        .where(
            PenggunaInternal.id_pengguna == id_pengguna, 
            PenggunaInternal.status_jabatan.is_(True)
        )
    )
    return session.scalar(query)

