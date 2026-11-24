from pydantic import BaseModel, ConfigDict


class TokoOut(BaseModel):
   

    model_config = ConfigDict(from_attributes=True)

    id_lokasi: int
    kode_lokasi: str
    nama_lokasi: str
    alamat_lokasi: str
    no_telepon: str | None


class StokTokoOut(TokoOut):

    stok_tersedia: int
