from contextlib import contextmanager
from typing import Annotated, Literal

from fastapi import APIRouter, Depends, HTTPException, Path, Query, status
from sqlalchemy.orm import Session

from app.api.deps import wajib_peran
from app.models import PenggunaInternal
from app.models.session import get_db
from app.schemas.kasir import (
    BarangKasirOut, BarisBaruIn, BarisUbahIn, DaftarNotaOut, MetodePembayaranOut, NotaBaruIn,
    NotaOut, NotaUbahIn, PromoOut, SelesaikanNotaIn,
)
from app.services import kasir as layanan

router = APIRouter(prefix="/api/internal", tags=["kasir"])
SesiDb = Annotated[Session, Depends(get_db)]
PenggunaKasir = Annotated[PenggunaInternal, Depends(wajib_peran("karyawan", "owner"))]
IdPath = Annotated[int, Path(gt=0, le=2_147_483_647)]


@contextmanager
def _terjemahkan_error(asal: str = "body"):
    try:
        yield
    except layanan.AksesKasirDitolak as error:
        raise HTTPException(status.HTTP_403_FORBIDDEN, detail=str(error)) from None
    except layanan.DataKasirTidakDitemukan as error:
        raise HTTPException(status.HTTP_404_NOT_FOUND, detail=str(error)) from None
    except layanan.KonflikKasir as error:
        raise HTTPException(status.HTTP_409_CONFLICT, detail=str(error)) from None
    except layanan.InputKasirTidakValid as error:
        raise HTTPException(
            status.HTTP_422_UNPROCESSABLE_CONTENT,
            detail=[{"loc": [asal, error.field], "msg": str(error), "type": "value_error"}],
        ) from None


def _pengubah_nota(pengguna: PenggunaKasir) -> PenggunaInternal:
    with _terjemahkan_error():
        layanan.wajib_karyawan(pengguna)
    return pengguna


PengubahNota = Annotated[PenggunaInternal, Depends(_pengubah_nota)]


@router.get("/kasir/produk", response_model=list[BarangKasirOut])
def daftar_barang(db: SesiDb, pengguna: PenggunaKasir, cari: str | None = None, id_lokasi: int | None = None):
    with _terjemahkan_error("query"):
        return layanan.daftar_barang(db, pengguna, id_lokasi, cari)


@router.get("/promo", response_model=list[PromoOut], dependencies=[Depends(wajib_peran("karyawan", "owner"))])
def daftar_promo(db: SesiDb):
    return layanan.daftar_promo(db)


@router.get(
    "/metode-pembayaran", response_model=list[MetodePembayaranOut],
    dependencies=[Depends(wajib_peran("karyawan", "owner"))],
)
def daftar_metode(db: SesiDb):
    return layanan.daftar_metode(db)


@router.get("/transaksi", response_model=DaftarNotaOut)
def daftar_nota(
    db: SesiDb,
    pengguna: PenggunaKasir,
    status_transaksi: Annotated[
        Literal["draft", "selesai", "dibatalkan"] | None, Query(alias="status")
    ] = None,
    id_lokasi: Annotated[int | None, Query(gt=0, le=2_147_483_647)] = None,
    cari: Annotated[str | None, Query(max_length=30)] = None,
    batas: Annotated[int, Query(ge=1, le=100)] = 20,
    offset: Annotated[int, Query(ge=0)] = 0,
):
    with _terjemahkan_error("query"):
        return layanan.daftar_nota(
            db, pengguna, id_lokasi=id_lokasi, status=status_transaksi,
            cari=cari, batas=batas, offset=offset,
        )


@router.post("/transaksi", response_model=NotaOut, status_code=status.HTTP_201_CREATED)
def buat_nota(data: NotaBaruIn, db: SesiDb, pengguna: PengubahNota):
    with _terjemahkan_error():
        return layanan.buat_nota(db, pengguna, data.id_pelanggan)


@router.get("/transaksi/{id}", response_model=NotaOut)
def ambil_nota(id: IdPath, db: SesiDb, pengguna: PenggunaKasir):
    with _terjemahkan_error():
        return layanan.ambil_nota(db, pengguna, id)


@router.patch("/transaksi/{id}", response_model=NotaOut)
def ubah_member(id: IdPath, data: NotaUbahIn, db: SesiDb, pengguna: PengubahNota):
    with _terjemahkan_error():
        return layanan.ubah_member(db, pengguna, id, data.id_pelanggan)


@router.post("/transaksi/{id}/baris", response_model=NotaOut, status_code=status.HTTP_201_CREATED)
def tambah_baris(id: IdPath, data: BarisBaruIn, db: SesiDb, pengguna: PengubahNota):
    with _terjemahkan_error():
        return layanan.tambah_baris(db, pengguna, id, data)


@router.patch("/transaksi/{id}/baris/{no_baris}", response_model=NotaOut)
def ubah_baris(id: IdPath, no_baris: IdPath, data: BarisUbahIn, db: SesiDb, pengguna: PengubahNota):
    with _terjemahkan_error():
        return layanan.ubah_baris(db, pengguna, id, no_baris, data)


@router.delete("/transaksi/{id}/baris/{no_baris}", response_model=NotaOut)
def hapus_baris(id: IdPath, no_baris: IdPath, db: SesiDb, pengguna: PengubahNota):
    with _terjemahkan_error():
        return layanan.hapus_baris(db, pengguna, id, no_baris)


@router.put("/transaksi/{id}/promo/{id_promo}", response_model=NotaOut)
def pasang_promo(id: IdPath, id_promo: IdPath, db: SesiDb, pengguna: PengubahNota):
    with _terjemahkan_error():
        return layanan.pasang_promo(db, pengguna, id, id_promo)


@router.delete("/transaksi/{id}/promo/{id_promo}", response_model=NotaOut)
def lepas_promo(id: IdPath, id_promo: IdPath, db: SesiDb, pengguna: PengubahNota):
    with _terjemahkan_error():
        return layanan.lepas_promo(db, pengguna, id, id_promo)


@router.post("/transaksi/{id}/selesaikan", response_model=NotaOut)
def selesaikan_nota(id: IdPath, data: SelesaikanNotaIn, db: SesiDb, pengguna: PengubahNota):
    with _terjemahkan_error():
        return layanan.selesaikan_nota(db, pengguna, id, data)


@router.post("/transaksi/{id}/batalkan", response_model=NotaOut)
def batalkan_nota(id: IdPath, db: SesiDb, pengguna: PengubahNota):
    with _terjemahkan_error():
        return layanan.batalkan_nota(db, pengguna, id)
