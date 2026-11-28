from dataclasses import dataclass
from datetime import date

from sqlalchemy.orm import Session

from app.dao import laporan as dao, persediaan
from app.schemas.laporan import KategoriOut, PegawaiOut, PenjualanOut, ProdukTerlarisOut
from app.schemas.persediaan import PersediaanOut


class RentangTanggalTidakValid(Exception):
    pass


@dataclass(frozen=True)
class FilterTransaksi:
    dari: date | None
    sampai: date | None
    id_lokasi: int | None

    def __post_init__(self):
        if self.dari is not None and self.sampai is not None and self.dari > self.sampai:
            raise RentangTanggalTidakValid("Tanggal dari tidak boleh setelah tanggal sampai")


def produk_terlaris(session: Session, filter_: FilterTransaksi, batas: int) -> list[ProdukTerlarisOut]:
    data = dao.produk_terlaris(session, filter_.dari, filter_.sampai, filter_.id_lokasi, batas)
    return [ProdukTerlarisOut.model_validate(row) for row in data]


def penjualan(session: Session, filter_: FilterTransaksi, per: dao.Periode) -> list[PenjualanOut]:
    data = dao.penjualan(session, filter_.dari, filter_.sampai, filter_.id_lokasi, per)
    return [PenjualanOut.model_validate(row) for row in data]


def kategori(session: Session, filter_: FilterTransaksi) -> list[KategoriOut]:
    data = dao.kategori(session, filter_.dari, filter_.sampai, filter_.id_lokasi)
    return [KategoriOut.model_validate(row) for row in data]


def pegawai(session: Session, filter_: FilterTransaksi) -> list[PegawaiOut]:
    data = dao.pegawai(session, filter_.dari, filter_.sampai, filter_.id_lokasi)
    return [PegawaiOut.model_validate(row) for row in data]


def stok_menipis(session: Session, id_lokasi: int | None) -> list[PersediaanOut]:
    stok = persediaan.daftar_persediaan_internal(session, id_lokasi, hanya_menipis=True)
    stok.sort(key=lambda item: (
        item.stok_tersedia - item.batas_stok_minimum, item.id_lokasi,
        item.kode_rak, item.id_persediaan,
    ))
    return [PersediaanOut.model_validate(item) for item in stok]
