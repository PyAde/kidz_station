from datetime import datetime
from decimal import Decimal
from typing import Annotated, Literal

from pydantic import AliasPath, BaseModel, ConfigDict, Field

from app.schemas.member import MemberOut
from app.schemas.rentang_usia import RentangUsiaOut

Id = Annotated[int, Field(gt=0, le=2_147_483_647)]
Usia = Annotated[int, Field(ge=0, le=2_147_483_647)]
UangSatuan = Annotated[Decimal, Field(ge=0, max_digits=12, decimal_places=2)]


class InputKasir(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)


class NotaBaruIn(InputKasir):
    id_pelanggan: Id | None = None


class NotaUbahIn(InputKasir):
    id_pelanggan: Id | None


class BarisBaruIn(InputKasir):
    id_persediaan: Id
    jumlah: Id
    usia_pengguna: Usia
    potongan_per_produk: UangSatuan = Decimal("0.00")


class BarisUbahIn(InputKasir):
    # Field yang absen memakai nilai lama, sedangkan null eksplisit ditolak.
    jumlah: Id = Field(default=None)
    potongan_per_produk: UangSatuan = Field(default=None)


class SelesaikanNotaIn(InputKasir):
    gunakan_poin: bool = False
    poin_digunakan: Annotated[int, Field(ge=0, le=2_147_483_647)] = 0
    id_metode_pembayaran: Id
    uang_diterima: Decimal | None = Field(default=None, ge=0, decimal_places=2)
    referensi_pembayaran: str | None = Field(default=None, max_length=100)


class BarangKasirOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id_persediaan: int
    kode_rak: str
    stok_tersedia: int
    sku: str = Field(validation_alias=AliasPath("produk", "sku"))
    nama_produk: str = Field(validation_alias=AliasPath("produk", "nama_produk"))
    harga_jual: Decimal = Field(validation_alias=AliasPath("produk", "harga_jual"))
    rentang_usia: RentangUsiaOut = Field(validation_alias=AliasPath("produk", "rentang_usia"))


class PromoOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id_promo: int
    nama_promo: str
    jenis_diskon: Literal["persen", "nominal"]
    nilai_diskon: Decimal


class MetodePembayaranOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id_metode_pembayaran: int
    nama_metode: str


class BarisNotaOut(BaseModel):
    no_baris: int
    id_persediaan: int
    sku: str
    nama_produk: str
    jumlah: int
    harga_satuan: Decimal
    potongan_per_produk: Decimal
    usia_pengguna: int
    subtotal: Decimal


class PromoNotaOut(BaseModel):
    id_promo: int
    nama_promo: str
    nominal_potongan: Decimal


class RingkasanNotaOut(BaseModel):
    subtotal: Decimal
    potongan_barang: Decimal
    potongan_promo: Decimal
    sisa_tagihan: Decimal
    poin_maksimal: int
    potongan_poin: Decimal
    total_bayar: Decimal
    perkiraan_poin_diperoleh: int


class PembayaranNotaOut(BaseModel):
    id_metode_pembayaran: int
    nama_metode: str
    tanggal_pembayaran: datetime
    jumlah_pembayaran: Decimal
    referensi_pembayaran: str | None


class NotaOut(BaseModel):
    id_transaksi: int
    nomor_nota: str
    status_transaksi: Literal["draft", "selesai", "dibatalkan"]
    tanggal_transaksi: datetime
    id_lokasi: int
    pelanggan: MemberOut | None
    baris: list[BarisNotaOut]
    promo: list[PromoNotaOut]
    ringkasan: RingkasanNotaOut
    pembayaran: PembayaranNotaOut | None
