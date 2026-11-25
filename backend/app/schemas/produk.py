from decimal import Decimal

from pydantic import BaseModel, ConfigDict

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
