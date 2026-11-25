from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.api.deps import pengguna_saat_ini
from app.core.token import buat_token
from app.models.pengguna_internal import PenggunaInternal
from app.models.session import get_db
from app.schemas.auth import LoginIn, PenggunaSayaOut, TokenOut
from app.services import auth as service

router = APIRouter(prefix="/api/auth", tags=["Login internal"])

SesiDb = Annotated[Session, Depends(get_db)]


@router.post(
    "/login",
    response_model=TokenOut,
    responses={
        401: {"description": "Nama login atau password salah."},
        403: {"description": "Akun tidak aktif."},
    },
)
def login(db: SesiDb, data: LoginIn) -> TokenOut:
    try:
        pengguna = service.autentikasi(db, data.nama_login, data.password)
    except service.LoginGagal:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Nama login atau password salah",
        )
    except service.AkunNonaktif:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Akun tidak aktif",
        )

    return TokenOut(
        access_token=buat_token(pengguna.id_pengguna, pengguna.peran_akses),
        pengguna=service.profil(pengguna),
    )


@router.get("/saya", response_model=PenggunaSayaOut)
def saya(pengguna: Annotated[PenggunaInternal, Depends(pengguna_saat_ini)]) -> PenggunaSayaOut:
    """Data akun yang sedang login, dibaca dari token."""
    return service.profil(pengguna)
