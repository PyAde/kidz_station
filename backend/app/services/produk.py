from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session
from sqlalchemy.orm.exc import StaleDataError

from app.dao import produk as dao
from app.dao.produk import STATUS_DIJUAL
from app.models import Produk, RentangUsia
from app.schemas.produk import ProdukBaruIn, ProdukUbahIn, StatusProduk


class ProdukTidakDitemukan(Exception):
    pass


class RentangUsiaTidakDitemukan(Exception):
    pass


class SKUSudahDipakai(Exception):
    pass


class ProdukPunyaStok(Exception):
    pass


def _ambil_produk(session: Session, id_produk: int) -> Produk:
    produk = dao.ambil_produk(session, id_produk)
    if produk is None:
        raise ProdukTidakDitemukan()
    return produk


def _ambil_rentang_usia(session: Session, id_rentang_usia: int) -> RentangUsia:
    rentang = session.get(RentangUsia, id_rentang_usia)
    if rentang is None:
        raise RentangUsiaTidakDitemukan()
    return rentang


def daftar_produk(
    session: Session, status: StatusProduk | None = None, cari: str | None = None
) -> list[Produk]:
    return dao.daftar_produk_internal(session, status, cari.strip() if cari else None)


def tambah_produk(session: Session, data: ProdukBaruIn) -> Produk:
    if dao.cari_by_sku(session, data.sku) is not None:
        raise SKUSudahDipakai()

    rentang = _ambil_rentang_usia(session, data.id_rentang_usia)
    produk = Produk(
        **data.model_dump(exclude={"id_rentang_usia"}),
        rentang_usia=rentang,
        status_produk=STATUS_DIJUAL,
    )
    try:
        dao.tambah_produk(session, produk)
        session.commit()
    except IntegrityError as error:
        session.rollback()
        kode = error.orig.args[0]
        if kode == 1062:  # MySQL/MariaDB: unique key duplikat.
            raise SKUSudahDipakai() from error
        if kode == 1452:  # FK rentang usia sudah tidak ada saat INSERT.
            raise RentangUsiaTidakDitemukan() from error
        raise
    return produk


def ubah_produk(session: Session, id_produk: int, data: ProdukUbahIn) -> Produk:
    produk = _ambil_produk(session, id_produk)
    perubahan = data.model_dump(exclude_unset=True)
    id_rentang_usia = perubahan.pop("id_rentang_usia", None)
    if id_rentang_usia is not None:
        produk.rentang_usia = _ambil_rentang_usia(session, id_rentang_usia)
    for field, nilai in perubahan.items():
        setattr(produk, field, nilai)

    try:
        session.commit()
    except IntegrityError as error:
        session.rollback()
        if error.orig.args[0] == 1452:
            raise RentangUsiaTidakDitemukan() from error
        raise
    except StaleDataError as error:
        session.rollback()
        raise ProdukTidakDitemukan() from error
    return produk


def hapus_produk(session: Session, id_produk: int) -> None:
    produk = _ambil_produk(session, id_produk)
    if dao.produk_punya_stok(session, id_produk):
        raise ProdukPunyaStok()

    try:
        dao.hapus_produk(session, produk)
        session.commit()
    except IntegrityError as error:
        session.rollback()
        if error.orig.args[0] in (1048, 1451):
            # Stok ditambahkan setelah pengecekan. FK mencegah penghapusan.
            raise ProdukPunyaStok() from error
        raise
