from datetime import datetime

from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session, selectinload

from app.dao.persediaan import STOK_TERSEDIA
from app.dao.produk import STATUS_DIJUAL
from app.models import DetailTransaksi, Lokasi, Persediaan, Produk, Transaksi, TransaksiPromo


def waktu_server(session: Session) -> datetime:
    return session.execute(select(func.current_timestamp())).scalar_one()


def toko_aktif(session: Session, id_lokasi: int) -> Lokasi | None:
    # Baca status saat ini meskipun autentikasi sudah membuka snapshot.
    query = (
        select(Lokasi)
        .where(Lokasi.id_lokasi == id_lokasi, Lokasi.jenis_lokasi == "Toko", Lokasi.aktif.is_(True))
        .with_for_update(read=True)
        .execution_options(populate_existing=True)
    )
    return session.scalar(query)


def daftar_barang(session: Session, id_lokasi: int, cari: str | None) -> list[Persediaan]:
    query = (
        select(Persediaan)
        .join(Persediaan.produk)
        .options(selectinload(Persediaan.produk).selectinload(Produk.rentang_usia))
        .where(
            Persediaan.id_lokasi == id_lokasi, STOK_TERSEDIA > 0,
            Produk.status_produk == STATUS_DIJUAL,
        )
        .order_by(Produk.nama_produk, Produk.sku, Persediaan.kode_rak, Persediaan.id_persediaan)
    )
    if cari:
        query = query.where(or_(
            Produk.sku.contains(cari, autoescape=True),
            Produk.nama_produk.contains(cari, autoescape=True),
            Produk.merek.contains(cari, autoescape=True),
        ))
    return list(session.scalars(query))


def produk_terkini(session: Session, id_produk: int) -> Produk:
    query = (
        select(Produk)
        .options(selectinload(Produk.rentang_usia))
        .where(Produk.id_produk == id_produk)
        .with_for_update(read=True)
        .execution_options(populate_existing=True)
    )
    return session.execute(query).scalar_one()


def tambah_nota(session: Session, nota: Transaksi) -> None:
    session.add(nota)
    session.flush()


def baris_nota_terkunci(session: Session, id_transaksi: int) -> list[DetailTransaksi]:
    query = (
        select(DetailTransaksi)
        .options(selectinload(DetailTransaksi.persediaan).selectinload(Persediaan.produk))
        .where(DetailTransaksi.id_transaksi == id_transaksi)
        .order_by(DetailTransaksi.no_baris)
        .with_for_update()
        .execution_options(populate_existing=True)
    )
    return list(session.scalars(query))


def promo_nota_terkunci(session: Session, id_transaksi: int) -> list[TransaksiPromo]:
    query = (
        select(TransaksiPromo)
        .options(selectinload(TransaksiPromo.promo))
        .where(TransaksiPromo.id_transaksi == id_transaksi)
        .order_by(TransaksiPromo.id_promo)
        .with_for_update()
        .execution_options(populate_existing=True)
    )
    return list(session.scalars(query))
