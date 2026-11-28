from fastapi import APIRouter, Depends, HTTPException, Response, status
from sqlalchemy.orm import Session

from app.api.deps import wajib_peran
from app.models.session import get_db
from app.schemas.produk import ProdukBaruIn, ProdukInternalOut, ProdukUbahIn, StatusProduk
from app.services import produk as layanan

router = APIRouter(prefix="/api/internal/produk", tags=["produk internal"])
staff_atau_owner = Depends(wajib_peran("staff", "owner"))


def _rentang_usia_tidak_ditemukan() -> HTTPException:
    return HTTPException(
        status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
        detail=[
            {
                "loc": ["body", "id_rentang_usia"],
                "msg": "Rentang usia tidak ditemukan",
                "type": "value_error",
            }
        ],
    )


@router.get("", response_model=list[ProdukInternalOut], dependencies=[staff_atau_owner])
def daftar(
    status: StatusProduk | None = None,
    cari: str | None = None,
    session: Session = Depends(get_db),
):
    return layanan.daftar_produk(session, status, cari)


@router.post(
    "",
    response_model=ProdukInternalOut,
    status_code=status.HTTP_201_CREATED,
    dependencies=[staff_atau_owner],
)
def tambah(data: ProdukBaruIn, session: Session = Depends(get_db)):
    try:
        return layanan.tambah_produk(session, data)
    except layanan.SKUSudahDipakai:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT, detail="SKU sudah dipakai produk lain"
        ) from None
    except layanan.RentangUsiaTidakDitemukan:
        raise _rentang_usia_tidak_ditemukan() from None


@router.patch(
    "/{id_produk}", response_model=ProdukInternalOut, dependencies=[staff_atau_owner]
)
def ubah(id_produk: int, data: ProdukUbahIn, session: Session = Depends(get_db)):
    try:
        return layanan.ubah_produk(session, id_produk, data)
    except layanan.ProdukTidakDitemukan:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Produk tidak ditemukan"
        ) from None
    except layanan.RentangUsiaTidakDitemukan:
        raise _rentang_usia_tidak_ditemukan() from None


@router.delete(
    "/{id_produk}",
    status_code=status.HTTP_204_NO_CONTENT,
    response_class=Response,
    dependencies=[Depends(wajib_peran("owner"))],
)
def hapus(id_produk: int, session: Session = Depends(get_db)):
    try:
        layanan.hapus_produk(session, id_produk)
    except layanan.ProdukTidakDitemukan:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Produk tidak ditemukan"
        ) from None
    except layanan.ProdukPunyaStok:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Produk sudah punya stok atau transaksi; nonaktifkan saja",
        ) from None
    return Response(status_code=status.HTTP_204_NO_CONTENT)
