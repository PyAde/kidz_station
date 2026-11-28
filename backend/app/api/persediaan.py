from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.api.deps import wajib_peran
from app.models import PenggunaInternal
from app.models.session import get_db
from app.schemas.persediaan import PersediaanBaruIn, PersediaanOut, PersediaanUbahIn
from app.services import persediaan as layanan

router = APIRouter(prefix="/api/internal/persediaan", tags=["persediaan internal"])
PenggunaPersediaan = Annotated[PenggunaInternal, Depends(wajib_peran("staff", "owner"))]


def _input_tidak_valid(error: layanan.InputPersediaanTidakValid) -> HTTPException:
    return HTTPException(
        status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
        detail=[{"loc": ["body", error.field], "msg": str(error), "type": "value_error"}],
    )


def _akses_ditolak() -> HTTPException:
    return HTTPException(
        status_code=status.HTTP_403_FORBIDDEN, detail="Akses ditolak untuk lokasi ini"
    )


@router.get("", response_model=list[PersediaanOut])
def daftar(
    pengguna: PenggunaPersediaan,
    menipis: bool = False,
    id_lokasi: int | None = None,
    session: Session = Depends(get_db),
):
    try:
        return layanan.daftar_persediaan(session, pengguna, id_lokasi, menipis)
    except layanan.AksesPersediaanDitolak:
        raise _akses_ditolak() from None


@router.post("", response_model=PersediaanOut, status_code=status.HTTP_201_CREATED)
def tambah(
    data: PersediaanBaruIn, pengguna: PenggunaPersediaan, session: Session = Depends(get_db)
):
    try:
        return layanan.tambah_persediaan(session, pengguna, data)
    except layanan.AksesPersediaanDitolak:
        raise _akses_ditolak() from None
    except layanan.InputPersediaanTidakValid as error:
        raise _input_tidak_valid(error) from None
    except layanan.PosisiSudahDipakai:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT, detail="Produk ini sudah ada di rak tersebut"
        ) from None


@router.patch("/{id_persediaan}", response_model=PersediaanOut)
def ubah(
    id_persediaan: int,
    data: PersediaanUbahIn,
    pengguna: PenggunaPersediaan,
    session: Session = Depends(get_db),
):
    try:
        return layanan.ubah_persediaan(session, pengguna, id_persediaan, data)
    except layanan.PersediaanTidakDitemukan:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Persediaan tidak ditemukan"
        ) from None
    except layanan.AksesPersediaanDitolak:
        raise _akses_ditolak() from None
    except layanan.InputPersediaanTidakValid as error:
        raise _input_tidak_valid(error) from None
