from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from app.models import Persediaan

STOK_TERSEDIA = Persediaan.stok_total - Persediaan.stok_disisihkan

def ambil_persediaan(session : Session, id_persediaan: int) -> Persediaan | None: 
    query = (
        select(Persediaan)
        .options(selectinload(Persediaan.produk), selectinload(Persediaan.lokasi))
        .where(Persediaan.id_persediaan == id_persediaan)
    )
    return session.scalars(query).first()

def daftar_per_lokasi(session : Session, id_lokasi : int) -> list[Persediaan]: 
    query = (
        select(Persediaan)
        .options(selectinload(Persediaan.produk))
        .where(Persediaan.id_lokasi == id_lokasi)
        .order_by(Persediaan.kode_rak, Persediaan.id_produk)
    )
    return list(session.scalars(query))

def sumber_lokasi(session : Session, id_lokasi: int , id_produk : int) -> list[Persediaan]: 
    query = (
        select(Persediaan)
        .where(
            Persediaan.id_lokasi == id_lokasi, 
            Persediaan.id_produk == id_produk, 
            STOK_TERSEDIA>0
        )
        .order_by(STOK_TERSEDIA.desc(), Persediaan.kode_rak)
    )
    return list(session.scalars(query))

def daftar_stok_menipis(session: Session, id_lokasi: int | None = None) -> list[Persediaan]: 
    query = (
        select(Persediaan)
        .options(selectinload(Persediaan.produk), selectinload(Persediaan.lokasi))
        .where(STOK_TERSEDIA <= Persediaan.batas_stok_minimum)
        .order_by(Persediaan.id_lokasi, Persediaan.kode_rak)
    )
    if id_lokasi is not None: 
        query = query.where(Persediaan.id_lokasi == id_lokasi)
    return list(session.scalars(query))

def kunci_persediaan(session: Session, id_persediaan: int) -> Persediaan | None: 
    query = (
        select(Persediaan)
        .where(Persediaan.id_persediaan == id_persediaan)
        .with_for_update()
        .execution_options(populate_existing=True)
    )
    return session.scalars(query).first()