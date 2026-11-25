from pydantic import BaseModel, ConfigDict, Field


class LoginIn(BaseModel):
    nama_login: str = Field(min_length=1, max_length=50)
    password: str = Field(min_length=1, max_length=128)


class PenggunaSayaOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id_pengguna: int
    nama_lengkap: str
    jabatan: str
    peran_akses: str
    id_lokasi: int | None


class TokenOut(BaseModel):
    access_token: str
    token_type: str = "bearer"
    pengguna: PenggunaSayaOut