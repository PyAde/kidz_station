from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Path, Query
from sqlalchemy.orm import Session

from app.models.session import get_db
from app.schemas.lokasi import TokoOut
from app.schemas.produk import ProdukDetailOut, ProdukKatalogOut
from app.schemas.rentang_usia import RentangUsiaOut
from app.services import katalog as service

router = APIRouter(prefix="/api/publik", tags=["Katalog publik"])

SesiDb = Annotated[Session, Depends(get_db)]


@router.get("/produk", response_model=list[ProdukKatalogOut])
def daftar_produk(
    db: SesiDb,
    umur: Annotated[
        int | None,
        Query(ge=0, le=150, description="Saring produk yang rentang usianya memuat umur ini."),
    ] = None,
) -> list[ProdukKatalogOut]:
    
    return service.daftar_katalog(db, umur)


@router.get(
    "/produk/{id_produk}",
    response_model=ProdukDetailOut,
    responses={404: {"description": "Produk tidak ditemukan atau tidak dijual."}},
)
def detail_produk(
    db: SesiDb,
    id_produk: Annotated[int, Path(ge=1)],
) -> ProdukDetailOut:
  
    produk = service.detail_produk(db, id_produk)
    if produk is None:
        raise HTTPException(status_code=404, detail="Produk tidak ditemukan.")
    return produk


@router.get("/lokasi", response_model=list[TokoOut])
def daftar_lokasi(db: SesiDb) -> list[TokoOut]:
    """Daftar toko aktif untuk halaman lokasi."""
    return service.daftar_toko(db)


@router.get("/rentang-usia", response_model=list[RentangUsiaOut])
def daftar_rentang_usia(db: SesiDb) -> list[RentangUsiaOut]:
    """Semua rentang usia untuk pilihan filter katalog."""
    return service.daftar_rentang(db)
