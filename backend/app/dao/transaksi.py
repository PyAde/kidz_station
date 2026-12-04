from datetime import datetime
from decimal import Decimal

from sqlalchemy import Select, func, select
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
    query = select(Transaksi).where(Transaksi.nomor_nota == nomor_nota, BELUM_DIHAPUS)
    return session.scalars(query).first()


def _saring(
    query: Select,
    id_lokasi: int | None,
    status: str | None,
    dari: datetime | None,
    sampai: datetime | None,
    cari: str | None,
) -> Select:
    query = query.where(BELUM_DIHAPUS)
    if id_lokasi is not None:
        query = query.where(Transaksi.id_lokasi == id_lokasi)
    if status is not None:
        query = query.where(Transaksi.status_transaksi == status)
    if dari is not None:
        query = query.where(Transaksi.tanggal_transaksi >= dari)
    if sampai is not None:
        query = query.where(Transaksi.tanggal_transaksi < sampai)
    if cari:
        query = query.where(Transaksi.nomor_nota.contains(cari, autoescape=True))
    return query


def daftar_transaksi(
    session: Session,
    id_lokasi: int | None = None,
    status: str | None = None,
    dari: datetime | None = None,
    sampai: datetime | None = None,
    batas: int = 50,
    lewati: int = 0,
    cari: str | None = None,
) -> list[Transaksi]:
    if batas < 1:
        raise ValueError("batas minimal 1")
    if lewati < 0:
        raise ValueError("lewati tidak boleh negatif")

    query = select(Transaksi).options(
        selectinload(Transaksi.lokasi),
        selectinload(Transaksi.pelanggan),
        selectinload(Transaksi.pembuat),
    )
    query = _saring(query, id_lokasi, status, dari, sampai, cari)
    query = (
        query.order_by(Transaksi.tanggal_transaksi.desc(), Transaksi.id_transaksi.desc())
        .limit(batas)
        .offset(lewati)
    )
    return list(session.scalars(query))


def hitung_transaksi(
    session: Session,
    id_lokasi: int | None = None,
    status: str | None = None,
    dari: datetime | None = None,
    sampai: datetime | None = None,
    cari: str | None = None,
) -> int:
    query = _saring(
        select(func.count()).select_from(Transaksi), id_lokasi, status, dari, sampai, cari
    )
    return session.scalar(query) or 0


def nilai_barang_per_nota(
    session: Session, daftar_id: list[int]
) -> dict[int, tuple[int, Decimal, Decimal]]:
    """id_transaksi -> (jumlah baris, subtotal, potongan barang), satu query agregasi."""
    if not daftar_id:
        return {}
    query = (
        select(
            DetailTransaksi.id_transaksi,
            func.count(),
            func.sum(DetailTransaksi.jumlah * DetailTransaksi.harga_satuan),
            func.sum(DetailTransaksi.jumlah * DetailTransaksi.potongan_per_produk),
        )
        .where(DetailTransaksi.id_transaksi.in_(daftar_id))
        .group_by(DetailTransaksi.id_transaksi)
    )
    return {
        id_transaksi: (int(baris), Decimal(subtotal), Decimal(potongan))
        for id_transaksi, baris, subtotal, potongan in session.execute(query)
    }


def potongan_promo_per_nota(session: Session, daftar_id: list[int]) -> dict[int, Decimal]:
    # Dijumlahkan terpisah dari detail agar tidak tergandakan oleh JOIN.
    if not daftar_id:
        return {}
    query = (
        select(TransaksiPromo.id_transaksi, func.sum(TransaksiPromo.nominal_potongan))
        .where(TransaksiPromo.id_transaksi.in_(daftar_id))
        .group_by(TransaksiPromo.id_transaksi)
    )
    return {id_transaksi: Decimal(total) for id_transaksi, total in session.execute(query)}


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
