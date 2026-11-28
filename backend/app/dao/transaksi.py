from datetime import datetime

from sqlalchemy import func, select
from sqlalchemy.orm import Session, selectinload

from app.models import DetailTransaksi, Persediaan, Transaksi, TransaksiPromo

BELUM_DIHAPUS = Transaksi.deleted_at.is_(None)


def ambil_nota_lengkap(session: Session, id_transaksi: int) -> Transaksi | None:
    query = (
        select(Transaksi)
        .options(
            selectinload(Transaksi.lokasi),
            selectinload(Transaksi.pelanggan),
            selectinload(Transaksi.metode_pembayaran),
            selectinload(Transaksi.daftar_detail)
            .selectinload(DetailTransaksi.persediaan)
            .selectinload(Persediaan.produk),
            selectinload(Transaksi.daftar_promo).selectinload(TransaksiPromo.promo),
        )
        .where(Transaksi.id_transaksi == id_transaksi, BELUM_DIHAPUS)
    )
    return session.scalars(query).first()


def cari_by_nomor_nota(session: Session, nomor_nota: str) -> Transaksi | None:
    """Satu nota menurut nomor nota (tanpa detail), atau None."""
    query = select(Transaksi).where(Transaksi.nomor_nota == nomor_nota, BELUM_DIHAPUS)
    return session.scalars(query).first()


def daftar_transaksi(
    session: Session,
    id_lokasi: int | None = None,
    status: str | None = None,
    dari: datetime | None = None,
    sampai: datetime | None = None,
    batas: int = 50,
    lewati: int = 0,
) -> list[Transaksi]:
    if batas < 1:
        raise ValueError("batas minimal 1")
    if lewati < 0:
        raise ValueError("lewati tidak boleh negatif")

    query = (
        select(Transaksi)
        .options(selectinload(Transaksi.lokasi), selectinload(Transaksi.pelanggan))
        .where(BELUM_DIHAPUS)
    )
    if id_lokasi is not None:
        query = query.where(Transaksi.id_lokasi == id_lokasi)
    if status is not None:
        query = query.where(Transaksi.status_transaksi == status)
    if dari is not None:
        query = query.where(Transaksi.tanggal_transaksi >= dari)
    if sampai is not None:
        query = query.where(Transaksi.tanggal_transaksi < sampai)
    query = (
        query.order_by(Transaksi.tanggal_transaksi.desc(), Transaksi.id_transaksi.desc())
        .limit(batas)
        .offset(lewati)
    )
    return list(session.scalars(query))


def nomor_nota_terakhir(session: Session, awalan: str) -> str | None:
    query = (
        select(Transaksi.nomor_nota)
        .where(Transaksi.nomor_nota.startswith(awalan, autoescape=True))
        .order_by(Transaksi.nomor_nota.desc())
        .limit(1)
    )
    return session.scalars(query).first()


def nomor_baris_berikutnya(session: Session, id_transaksi: int, *, terkunci: bool = False) -> int:
    if terkunci:
        # Baca versi terbaru setelah memperoleh kunci nota, di luar snapshot lama.
        query = (
            select(DetailTransaksi.no_baris)
            .where(DetailTransaksi.id_transaksi == id_transaksi)
            .order_by(DetailTransaksi.no_baris.desc())
            .limit(1)
            .with_for_update()
        )
        return (session.scalar(query) or 0) + 1
    query = select(func.coalesce(func.max(DetailTransaksi.no_baris), 0) + 1).where(
        DetailTransaksi.id_transaksi == id_transaksi
    )
    return int(session.scalar(query) or 1)


def kunci_transaksi(
    session: Session, id_transaksi: int, *, termasuk_dihapus: bool = False
) -> Transaksi | None:
    query = (
        select(Transaksi)
        .where(Transaksi.id_transaksi == id_transaksi)
        .with_for_update()
        .execution_options(populate_existing=True)
    )
    if not termasuk_dihapus:
        query = query.where(BELUM_DIHAPUS)
    return session.scalars(query).first()
