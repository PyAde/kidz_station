from datetime import date
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field

class MemberOut(BaseModel): 
    model_config = ConfigDict(from_attributes=True)
    
    id_pelanggan: int 
    nomor_member : str 
    nama_pelanggan : str 
    no_telepon : str 
    tanggal_lahir : date | None 
    tanggal_daftar : date 
    status_member : str 
    saldo_poin : int 
    
class MemberBaruIn(BaseModel): 
    model_config = ConfigDict(str_strip_whitespace=True)
    
    nama_pelanggan : str = Field(min_length=1 , max_length=100)
    no_telepon : str  = Field(min_length= 8, max_length=20)
    tanggal_lahir : date | None = None
    
class MemberStatusIn(BaseModel):
    # Hanya status yang boleh diubah lewat endpoint ini; saldo poin dan data lain tidak.
    model_config = ConfigDict(extra="forbid")

    status_member: Literal["aktif", "nonaktif"]


class DaftarMemberOut(BaseModel):
    data:list[MemberOut]
    total: int 
    
    