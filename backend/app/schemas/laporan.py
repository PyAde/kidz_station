from datetime import date
from decimal import Decimal
import re
from typing import Annotated

from pydantic import BaseModel, BeforeValidator


def _tanggal_iso(nilai: object) -> object:
    if isinstance(nilai, str) and re.fullmatch(r"[0-9]{4}-[0-9]{2}-[0-9]{2}", nilai) is None:
        raise ValueError("Tanggal harus berformat YYYY-MM-DD")
    return nilai


TanggalLaporan = Annotated[date, BeforeValidator(_tanggal_iso)]


class ProdukTerlarisOut(BaseModel):
    id_produk: int
    sku: str
    nama_produk: str
    jumlah_terjual: int
    penjualan_kotor: Decimal


class PenjualanOut(BaseModel):
    periode: str
    jumlah_transaksi: int
    penjualan_bersih: Decimal


class KategoriOut(BaseModel):
    nama_kategori: str
    jumlah_terjual: int
    penjualan_kotor: Decimal


class PegawaiOut(BaseModel):
    id_pengguna: int
    nama_lengkap: str
    jumlah_transaksi: int
    penjualan_bersih: Decimal
