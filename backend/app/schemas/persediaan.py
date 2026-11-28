from datetime import datetime
from decimal import Decimal
from typing import Annotated

from pydantic import AliasPath, BaseModel, ConfigDict, Field, computed_field

JumlahStok = Annotated[int, Field(ge=0, le=2_147_483_647)]


class PersediaanBaruIn(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True, extra="forbid")

    id_produk: int = Field(gt=0)
    kode_rak: str = Field(min_length=1, max_length=20)
    stok_total: JumlahStok
    stok_disisihkan: JumlahStok
    batas_stok_minimum: JumlahStok
    biaya_rata_rata: Decimal = Field(ge=0, max_digits=14, decimal_places=4)
    id_lokasi: int | None = None


class PersediaanUbahIn(BaseModel):
    model_config = ConfigDict(extra="forbid")

    # Default dipakai untuk field yang absen. Null eksplisit tetap ditolak.
    stok_total: JumlahStok = Field(default=None)
    stok_disisihkan: JumlahStok = Field(default=None)
    batas_stok_minimum: JumlahStok = Field(default=None)


class PersediaanOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id_persediaan: int
    id_lokasi: int
    kode_lokasi: str = Field(validation_alias=AliasPath("lokasi", "kode_lokasi"))
    id_produk: int
    sku: str = Field(validation_alias=AliasPath("produk", "sku"))
    nama_produk: str = Field(validation_alias=AliasPath("produk", "nama_produk"))
    kode_rak: str
    stok_total: int
    stok_disisihkan: int
    stok_tersedia: int
    batas_stok_minimum: int
    diperbarui_pada: datetime
    diperbarui_oleh: str = Field(validation_alias=AliasPath("pengubah", "nama_lengkap"))

    @computed_field
    @property
    def menipis(self) -> bool:
        return self.stok_tersedia <= self.batas_stok_minimum
