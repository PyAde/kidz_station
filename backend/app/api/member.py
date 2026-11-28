from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from app.api.deps import wajib_peran
from app.models.session import get_db
from app.schemas.member import DaftarMemberOut, MemberBaruIn, MemberOut
from app.services.member import (
    MemberTidakDitemukan,
    TanggalLahirTidakValid,
    TeleponSudahTerdaftar,
    TeleponTidakValid,
    cari_member,
    daftar_member,
    daftar_member_baru,
)

router = APIRouter(
    prefix="/api/internal/member",
    tags=["member"],
    dependencies=[Depends(wajib_peran("karyawan", "owner"))],
)


@router.get("", response_model=DaftarMemberOut)
def daftar(
    batas: int = Query(50, ge=1, le=100),
    offset: int = Query(0, ge=0),
    session: Session = Depends(get_db),
) -> DaftarMemberOut:
    data, total = daftar_member(session, batas, offset)
    return DaftarMemberOut(data=[MemberOut.model_validate(p) for p in data], total=total)


@router.get("/cari", response_model=MemberOut)
def cari(
    kata_kunci: str = Query(min_length=1, max_length=30),
    session: Session = Depends(get_db),
):
    try:
        return cari_member(session, kata_kunci)
    except MemberTidakDitemukan:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND,
                            detail="Member tidak ditemukan")


@router.post("", response_model=MemberOut, status_code=status.HTTP_201_CREATED)
def daftar_baru(data: MemberBaruIn, session: Session = Depends(get_db)):
    try:
        return daftar_member_baru(session, data)
    except TeleponTidakValid:
        raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
                            detail="Nomor telepon harus angka diawali 08 (10–13 digit)")
    except TanggalLahirTidakValid:
        raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
                            detail="Tanggal lahir tidak boleh di masa depan")
    except TeleponSudahTerdaftar:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT,
                            detail="Nomor telepon sudah terdaftar")