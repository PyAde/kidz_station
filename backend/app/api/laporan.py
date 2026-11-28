from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from app.api.deps import wajib_peran
from app.dao import laporan as dao
from app.models.session import get_db
from app.schemas.laporan import KategoriOut, PegawaiOut, PenjualanOut, ProdukTerlarisOut, TanggalLaporan
from app.schemas.persediaan import PersediaanOut
from app.services import laporan as layanan

router = APIRouter(
    prefix="/api/internal/laporan", tags=["laporan owner"],
    dependencies=[Depends(wajib_peran("owner"))],
)

SesiDb = Annotated[Session, Depends(get_db)]


def filter_transaksi(
    dari: Annotated[TanggalLaporan | None, Query()] = None,
    sampai: Annotated[TanggalLaporan | None, Query()] = None,
    id_lokasi: int | None = None,
) -> layanan.FilterTransaksi:
    try:
        return layanan.FilterTransaksi(dari, sampai, id_lokasi)
    except layanan.RentangTanggalTidakValid as error:
        raise HTTPException(
            status.HTTP_422_UNPROCESSABLE_CONTENT,
            detail=[{"loc": ["query", "sampai"], "msg": str(error), "type": "value_error"}],
        ) from None
Filter = Annotated[layanan.FilterTransaksi, Depends(filter_transaksi)]


@router.get("/produk-terlaris", response_model=list[ProdukTerlarisOut])
def produk_terlaris(db: SesiDb, filter_: Filter, batas: Annotated[int, Query(ge=1, le=50)] = 5):
    return layanan.produk_terlaris(db, filter_, batas)


@router.get("/penjualan", response_model=list[PenjualanOut])
def penjualan(db: SesiDb, filter_: Filter, per: dao.Periode = "hari"):
    return layanan.penjualan(db, filter_, per)


@router.get("/kategori", response_model=list[KategoriOut])
def kategori(db: SesiDb, filter_: Filter):
    return layanan.kategori(db, filter_)


@router.get("/stok-menipis", response_model=list[PersediaanOut])
def stok_menipis(db: SesiDb, id_lokasi: int | None = None):
    return layanan.stok_menipis(db, id_lokasi)


@router.get("/pegawai", response_model=list[PegawaiOut])
def pegawai(db: SesiDb, filter_: Filter):
    return layanan.pegawai(db, filter_)
