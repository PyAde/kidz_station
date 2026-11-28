"""Akses produk untuk katalog publik dan pengelolaan internal.

Repository hanya mengambil data. Ia tidak melakukan commit dan tidak memutuskan
respons HTTP; keputusan "produk tidak ditemukan -> 404" ada di lapisan API.

Aturan data publik yang dijaga di sini:
- hanya produk berstatus 'Dijual';
- stok yang dihitung hanya dari lokasi berjenis 'Toko' yang aktif (gudang tidak ikut);
- stok tersedia = stok_total - stok_disisihkan, dijumlahkan dari semua rak di toko yang sama.
"""

from collections.abc import Sequence

from sqlalchemy import Integer, Row, and_, cast, exists, func, or_, select
from sqlalchemy.orm import Session, selectinload

from app.models import Lokasi, Persediaan, Produk

STATUS_DIJUAL = "Dijual"

STOK_TERSEDIA = Persediaan.stok_total - Persediaan.stok_disisihkan


LOKASI_TOKO_AKTIF = and_(Lokasi.jenis_lokasi == "Toko", Lokasi.aktif.is_(True))


def daftar_produk_dijual(session: Session) -> list[Produk]:
    """Semua produk berstatus Dijual, urut nama, beserta rentang usianya."""
    query = (
        select(Produk)
        .where(Produk.status_produk == STATUS_DIJUAL)
        .options(selectinload(Produk.rentang_usia))
        .order_by(Produk.nama_produk)
    )
    return list(session.scalars(query))


def ambil_produk_dijual(session: Session, id_produk: int) -> Produk | None:
    query = (
        select(Produk)
        .where(
            Produk.id_produk == id_produk,
            Produk.status_produk == STATUS_DIJUAL,
        )
        .options(selectinload(Produk.rentang_usia))
    )
    return session.scalar(query)


def total_stok_toko(
    session: Session, daftar_id_produk: Sequence[int]
) -> dict[int, int]:
    if not daftar_id_produk:
        return {}

    query = (
        select(
            Persediaan.id_produk,
            cast(func.sum(STOK_TERSEDIA), Integer).label("stok_tersedia"),
        )
        .join(Lokasi, Lokasi.id_lokasi == Persediaan.id_lokasi)
        .where(
            Persediaan.id_produk.in_(daftar_id_produk),
            LOKASI_TOKO_AKTIF,
        )
        .group_by(Persediaan.id_produk)
    )
    hasil = {id_produk: 0 for id_produk in daftar_id_produk}
    for id_produk, stok in session.execute(query):
        hasil[id_produk] = stok
    return hasil


def stok_per_toko(
    session: Session, id_produk: int
) -> Sequence[Row[tuple[int, str, str, str, int]]]:
    """Stok tersedia satu produk di setiap toko aktif, termasuk toko yang stoknya 0."""

    # Kolom toko yang ingin ditampilkan.
    kolom_toko = (
        Lokasi.id_lokasi,
        Lokasi.kode_lokasi,
        Lokasi.nama_lokasi,
        Lokasi.alamat_lokasi,
    )

    # Jumlah stok tersedia dari semua rak di satu toko.
    # SUM menghasilkan NULL bila toko tidak punya baris persediaan,
    # COALESCE mengubahnya menjadi 0, CAST membuat hasilnya int (bukan Decimal).
    jumlah_stok = cast(func.coalesce(func.sum(STOK_TERSEDIA), 0), Integer)

    # Pasangkan toko dengan baris persediaan produk ini saja.
    syarat_gabung = and_(
        Persediaan.id_lokasi == Lokasi.id_lokasi,
        Persediaan.id_produk == id_produk,
    )

    query = (
        select(*kolom_toko, jumlah_stok.label("stok_tersedia"))
        # LEFT JOIN: toko tetap muncul walaupun tidak punya stok produk ini.
        .outerjoin(Persediaan, syarat_gabung)
        .where(LOKASI_TOKO_AKTIF)
        .group_by(*kolom_toko)
        .order_by(Lokasi.nama_lokasi)
    )
    return session.execute(query).all()


def ambil_produk(session: Session, id_produk: int) -> Produk | None:
    query = (
        select(Produk)
        .where(Produk.id_produk == id_produk)
        .options(selectinload(Produk.rentang_usia))
    )
    return session.scalar(query)


def cari_by_sku(session: Session, sku: str) -> Produk | None:
    return session.scalar(select(Produk).where(Produk.sku == sku))


def daftar_produk_internal(
    session: Session, status: str | None = None, cari: str | None = None
) -> list[Produk]:
    query = (
        select(Produk)
        .options(selectinload(Produk.rentang_usia))
        .order_by(Produk.nama_produk)
    )
    if status is not None:
        query = query.where(Produk.status_produk == status)
    if cari:
        query = query.where(
            or_(
                Produk.sku.contains(cari, autoescape=True),
                Produk.nama_produk.contains(cari, autoescape=True),
                Produk.merek.contains(cari, autoescape=True),
            )
        )
    return list(session.scalars(query))


def tambah_produk(session: Session, produk: Produk) -> None:
    session.add(produk)
    session.flush()


def produk_punya_stok(session: Session, id_produk: int) -> bool:
    return bool(session.scalar(select(exists().where(Persediaan.id_produk == id_produk))))


def hapus_produk(session: Session, produk: Produk) -> None:
    session.delete(produk)
    session.flush()
