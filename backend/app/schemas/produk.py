from decimal import Decimal
from typing import Annotated, Literal

from pydantic import BaseModel, ConfigDict, Field, field_validator

from app.schemas.lokasi import StokTokoOut
from app.schemas.rentang_usia import RentangUsiaOut


class ProdukDasarOut(BaseModel):
  

    model_config = ConfigDict(from_attributes=True)

    id_produk: int
    sku: str
    nama_produk: str
    merek: str
    nama_kategori: str
    jenis_kelamin_sasaran: str
    harga_jual: Decimal
    rentang_usia: RentangUsiaOut


class ProdukKatalogOut(ProdukDasarOut):


    stok_tersedia: int


class ProdukDetailOut(ProdukKatalogOut):


    stok_per_toko: list[StokTokoOut]


StatusProduk = Literal["Dijual", "Tidak Dijual"]
JenisKelaminSasaran = Literal["Semua", "Laki-laki", "Perempuan"]
NamaProduk = Annotated[str, Field(min_length=1, max_length=150)]
NamaSingkat = Annotated[str, Field(min_length=1, max_length=100)]
HargaJual = Annotated[Decimal, Field(ge=0, max_digits=12, decimal_places=2)]
IdRentangUsia = Annotated[int, Field(gt=0)]


class ProdukInternalOut(ProdukDasarOut):
    status_produk: StatusProduk


class ProdukBaruIn(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True, extra="forbid")

    sku: str = Field(pattern=r"^[A-Z]{2,4}-[0-9]{3}$")
    nama_produk: NamaProduk
    merek: NamaSingkat
    nama_kategori: NamaSingkat
    id_rentang_usia: IdRentangUsia
    jenis_kelamin_sasaran: JenisKelaminSasaran = "Semua"
    harga_jual: HargaJual

    @field_validator("sku", mode="before")
    @classmethod
    def rapikan_sku(cls, nilai: object) -> object:
        return nilai.strip().upper() if isinstance(nilai, str) else nilai


class ProdukUbahIn(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True, extra="forbid")

    # Default dipakai untuk field yang absen. Null eksplisit tetap ditolak.
    nama_produk: NamaProduk = Field(default=None)
    merek: NamaSingkat = Field(default=None)
    nama_kategori: NamaSingkat = Field(default=None)
    id_rentang_usia: IdRentangUsia = Field(default=None)
    jenis_kelamin_sasaran: JenisKelaminSasaran = Field(default=None)
    harga_jual: HargaJual = Field(default=None)
    status_produk: StatusProduk = Field(default=None)
