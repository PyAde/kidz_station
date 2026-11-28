from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.dao import persediaan as dao
from app.dao.lokasi import ambil_lokasi
from app.dao.produk import ambil_produk
from app.models import PenggunaInternal, Persediaan
from app.schemas.persediaan import PersediaanBaruIn, PersediaanUbahIn


class PersediaanTidakDitemukan(Exception):
    pass


class AksesPersediaanDitolak(Exception):
    pass


class PosisiSudahDipakai(Exception):
    pass


class InputPersediaanTidakValid(Exception):
    def __init__(self, field: str, pesan: str):
        super().__init__(pesan)
        self.field = field


def _lokasi_pengguna(pengguna: PenggunaInternal, pilihan: int | None) -> int | None:
    if pengguna.peran_akses == "owner":
        return pilihan
    if pengguna.peran_akses == "staff" and pengguna.id_lokasi is not None:
        return pengguna.id_lokasi
    raise AksesPersediaanDitolak()


def _validasi_stok(stok_total: int, stok_disisihkan: int) -> None:
    if stok_disisihkan > stok_total:
        raise InputPersediaanTidakValid(
            "stok_disisihkan", "Stok disisihkan tidak boleh melebihi stok total"
        )


def daftar_persediaan(
    session: Session,
    pengguna: PenggunaInternal,
    id_lokasi: int | None = None,
    menipis: bool = False,
) -> list[Persediaan]:
    return dao.daftar_persediaan_internal(session, _lokasi_pengguna(pengguna, id_lokasi), menipis)


def tambah_persediaan(
    session: Session, pengguna: PenggunaInternal, data: PersediaanBaruIn
) -> Persediaan:
    id_lokasi = _lokasi_pengguna(pengguna, data.id_lokasi)
    if id_lokasi is None:
        raise InputPersediaanTidakValid("id_lokasi", "Lokasi wajib diisi untuk owner")
    lokasi = ambil_lokasi(session, id_lokasi)
    if lokasi is None:
        raise InputPersediaanTidakValid("id_lokasi", "Lokasi tidak ditemukan")
    produk = ambil_produk(session, data.id_produk)
    if produk is None:
        raise InputPersediaanTidakValid("id_produk", "Produk tidak ditemukan")
    _validasi_stok(data.stok_total, data.stok_disisihkan)
    if dao.cari_posisi(session, id_lokasi, data.kode_rak, data.id_produk) is not None:
        raise PosisiSudahDipakai()

    persediaan = Persediaan(
        **data.model_dump(exclude={"id_lokasi", "id_produk"}),
        lokasi=lokasi,
        produk=produk,
        pengubah=pengguna,
    )
    try:
        dao.tambah_persediaan(session, persediaan)
        session.commit()
    except IntegrityError as error:
        session.rollback()
        kode = error.orig.args[0]
        if kode == 1062:
            raise PosisiSudahDipakai() from error
        if kode == 1452:
            detail = str(error.orig.args[1])
            if "fk_persediaan_lokasi" in detail:
                raise InputPersediaanTidakValid("id_lokasi", "Lokasi tidak ditemukan") from error
            if "fk_persediaan_produk" in detail:
                raise InputPersediaanTidakValid("id_produk", "Produk tidak ditemukan") from error
        raise
    return persediaan


def ubah_persediaan(
    session: Session,
    pengguna: PenggunaInternal,
    id_persediaan: int,
    data: PersediaanUbahIn,
) -> Persediaan:
    id_lokasi = _lokasi_pengguna(pengguna, None)
    persediaan = dao.kunci_persediaan(session, id_persediaan)
    if persediaan is None:
        raise PersediaanTidakDitemukan()
    if id_lokasi is not None and persediaan.id_lokasi != id_lokasi:
        raise AksesPersediaanDitolak()

    perubahan = data.model_dump(exclude_unset=True)
    _validasi_stok(
        perubahan.get("stok_total", persediaan.stok_total),
        perubahan.get("stok_disisihkan", persediaan.stok_disisihkan),
    )
    for field, nilai in perubahan.items():
        setattr(persediaan, field, nilai)
    persediaan.pengubah = pengguna
    session.commit()
    return persediaan
