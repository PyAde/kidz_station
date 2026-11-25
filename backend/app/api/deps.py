from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy.orm import Session

from app.core.token import TokenTidakSah, baca_token
from app.dao.pengguna_internal import ambil_pengguna_aktif
from app.models.pengguna_internal import PenggunaInternal  # samakan dengan import di DAO
from app.models.session import get_db

_bearer = HTTPBearer(auto_error=False)


def pengguna_saat_ini(
    kredensial: HTTPAuthorizationCredentials | None = Depends(_bearer),
    session: Session = Depends(get_db),
) -> PenggunaInternal:
    gagal = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Sesi tidak valid, silakan login lagi",
        headers={"WWW-Authenticate": "Bearer"},
    )
    if kredensial is None:
        raise gagal
    try:
        isi = baca_token(kredensial.credentials)
    except TokenTidakSah:
        raise gagal

    pengguna = ambil_pengguna_aktif(session, int(isi["sub"]))
    if pengguna is None:          # akun dihapus/dinonaktifkan setelah login
        raise gagal
    return pengguna


def wajib_peran(*peran_diizinkan: str):
    def periksa(pengguna: PenggunaInternal = Depends(pengguna_saat_ini)) -> PenggunaInternal:
        if pengguna.peran_akses not in peran_diizinkan:
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN,
                                detail="Akses ditolak untuk peran ini")
        return pengguna
    return periksa