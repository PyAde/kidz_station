from datetime import date, datetime, time, timedelta
from typing import Literal

from sqlalchemy import distinct, func, select
from sqlalchemy.orm import Session

from app.models import DetailTransaksi, PenggunaInternal, Persediaan, Produk, Transaksi

Periode = Literal["hari", "bulan"]


def _filter_transaksi(dari: date | None, sampai: date | None, id_lokasi: int | None):
    kondisi = [Transaksi.status_transaksi == "selesai", Transaksi.deleted_at.is_(None)]
    if dari is not None:
        kondisi.append(Transaksi.tanggal_pembayaran >= datetime.combine(dari, time.min))
    # DATE/DATETIME MariaDB berhenti pada tahun 9999.
    if sampai is not None and sampai < date.max:
        batas_akhir = datetime.combine(sampai + timedelta(days=1), time.min)
        kondisi.append(Transaksi.tanggal_pembayaran < batas_akhir)
    if id_lokasi is not None:
        kondisi.append(Transaksi.id_lokasi == id_lokasi)
    return kondisi


_JUMLAH_TERJUAL = func.sum(DetailTransaksi.jumlah).label("jumlah_terjual")
_PENJUALAN_KOTOR = func.sum(
    DetailTransaksi.jumlah * DetailTransaksi.harga_satuan
).label("penjualan_kotor")
_JUMLAH_TRANSAKSI = func.count(distinct(Transaksi.id_transaksi)).label("jumlah_transaksi")
_PENJUALAN_BERSIH = func.sum(Transaksi.jumlah_pembayaran).label("penjualan_bersih")


def _penjualan_barang(*kolom):
    return (
        select(*kolom, _JUMLAH_TERJUAL, _PENJUALAN_KOTOR)
        .select_from(Transaksi)
        .join(DetailTransaksi, DetailTransaksi.id_transaksi == Transaksi.id_transaksi)
        .join(Persediaan, Persediaan.id_persediaan == DetailTransaksi.id_persediaan)
        .join(Produk, Produk.id_produk == Persediaan.id_produk)
    )


def produk_terlaris(
    session: Session, dari: date | None, sampai: date | None, id_lokasi: int | None, batas: int
):
    kolom = (Produk.id_produk, Produk.sku, Produk.nama_produk)
    query = (
        _penjualan_barang(*kolom)
        .where(*_filter_transaksi(dari, sampai, id_lokasi))
        .group_by(*kolom)
        .order_by(_JUMLAH_TERJUAL.desc(), Produk.sku, Produk.id_produk)
        .limit(batas)
    )
    return session.execute(query).mappings().all()


def penjualan(
    session: Session, dari: date | None, sampai: date | None, id_lokasi: int | None, per: Periode
):
    pola = "%Y-%m-%d" if per == "hari" else "%Y-%m"
    periode = func.date_format(Transaksi.tanggal_pembayaran, pola).label("periode")
    query = (
        select(periode, _JUMLAH_TRANSAKSI, _PENJUALAN_BERSIH)
        .where(*_filter_transaksi(dari, sampai, id_lokasi))
        .group_by(periode)
        .order_by(periode)
    )
    return session.execute(query).mappings().all()


def kategori(session: Session, dari: date | None, sampai: date | None, id_lokasi: int | None):
    query = (
        _penjualan_barang(Produk.nama_kategori)
        .where(*_filter_transaksi(dari, sampai, id_lokasi))
        .group_by(Produk.nama_kategori)
        .order_by(_PENJUALAN_KOTOR.desc(), Produk.nama_kategori)
    )
    return session.execute(query).mappings().all()


def pegawai(session: Session, dari: date | None, sampai: date | None, id_lokasi: int | None):
    query = (
        select(
            PenggunaInternal.id_pengguna, PenggunaInternal.nama_lengkap,
            _JUMLAH_TRANSAKSI, _PENJUALAN_BERSIH,
        )
        .select_from(Transaksi)
        .join(PenggunaInternal, PenggunaInternal.id_pengguna == Transaksi.created_by)
        .where(*_filter_transaksi(dari, sampai, id_lokasi))
        .group_by(PenggunaInternal.id_pengguna, PenggunaInternal.nama_lengkap)
        .order_by(_PENJUALAN_BERSIH.desc(), PenggunaInternal.nama_lengkap, PenggunaInternal.id_pengguna)
    )
    return session.execute(query).mappings().all()
