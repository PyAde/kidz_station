"""Cek service produk dan persediaan dalam transaksi yang selalu di-rollback."""

from decimal import Decimal
from unittest.mock import patch

from pydantic import ValidationError
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.core.database import get_engine
from app.dao.pengguna_internal import cari_by_nama_login
from app.models import Persediaan, Produk, RentangUsia
from app.schemas.persediaan import PersediaanBaruIn, PersediaanOut, PersediaanUbahIn
from app.schemas.produk import ProdukBaruIn, ProdukUbahIn
from app.services import persediaan, produk

ID_TIDAK_ADA = 2_147_483_647


def jumlah_baris(session: Session) -> tuple[int, int]:
    return (
        session.scalar(select(func.count()).select_from(Produk)),
        session.scalar(select(func.count()).select_from(Persediaan)),
    )


def cetak_rollback(awal: tuple[int, int], akhir: tuple[int, int]) -> None:
    for nama, sebelum, sesudah in zip(("produk", "persediaan"), awal, akhir):
        status = "OK" if sebelum == sesudah else "GAGAL"
        print(f"[{status}] Jumlah {nama} sebelum uji {sebelum}, setelah rollback {sesudah}")


def cek(nama: str, cocok: bool) -> None:
    print(f"[{'OK' if cocok else 'GAGAL'}] {nama}")
    if not cocok:
        raise SystemExit(1)


def harus_gagal(nama: str, exception, fungsi, *args, **kwargs):
    try:
        fungsi(*args, **kwargs)
    except exception as error:
        print(f"[OK] {nama} ({exception.__name__})")
        return error
    cek(nama, False)


def sku_kosong(session: Session) -> str:
    terpakai = {sku.upper() for sku in session.scalars(select(Produk.sku))}
    return next(sku for i in range(1000) if (sku := f"UJS-{i:03d}") not in terpakai)


def data_produk_baru(session: Session, id_rentang_usia: int) -> dict:
    return {
        "sku": sku_kosong(session).lower(),
        "nama_produk": "  Produk Uji Staff  ",
        "merek": "  Merek Uji  ",
        "nama_kategori": "  Kategori Uji  ",
        "harga_jual": "35000.00",
        "id_rentang_usia": id_rentang_usia,
    }


def uji_schema(data_produk: dict, data_stok: dict) -> None:
    for schema, data, masukan in (
        (ProdukBaruIn, data_produk, {
            "sku": ("A-012", "AB-12", "AB-٠١٢", "AB-1234"),
            "nama_produk": (" ", "a" * 151),
            "merek": (" ", "a" * 101),
            "nama_kategori": (" ", "a" * 101),
            "harga_jual": ("-1", "1.001", "10000000000.00"),
            "jenis_kelamin_sasaran": ("Lainnya",),
            "status_produk": ("Tidak Dijual",),
        }),
        (ProdukUbahIn, {}, {
            "sku": ("AB-012",), "status_produk": ("Aktif",),
            "harga_jual": (None, "-1", "1.001"), "id_rentang_usia": (None,),
        }),
        (PersediaanBaruIn, data_stok, {
            "kode_rak": (" ", "a" * 21),
            "stok_total": (-1, 1.5, 2_147_483_648),
            "stok_disisihkan": (-1,),
            "batas_stok_minimum": (-1,),
            "biaya_rata_rata": ("-1", "1.00001"),
            "diperbarui_oleh": (1,),
        }),
        (PersediaanUbahIn, {}, {
            "stok_total": (-1, None), "stok_disisihkan": (-1,),
            "batas_stok_minimum": (-1,), "biaya_rata_rata": ("1.0000",),
            "id_lokasi": (2,), "diperbarui_oleh": (1,),
        }),
    ):
        for field, nilai_nilai in masukan.items():
            for nilai in nilai_nilai:
                harus_gagal(
                    f"{schema.__name__} menolak {field}",
                    ValidationError, schema.model_validate, data | {field: nilai},
                )


def uji_service(session: Session) -> None:
    staff = cari_by_nama_login(session, "hadi.tk01")
    owner = cari_by_nama_login(session, "fajar.owner")
    karyawan = cari_by_nama_login(session, "gita.tk01")
    rentang = list(session.scalars(select(RentangUsia).order_by(RentangUsia.id_rentang_usia)))
    cek("fixture staff, owner, karyawan, dan minimal dua rentang usia", (
        staff is not None and staff.id_lokasi == 1 and owner is not None
        and karyawan is not None and len(rentang) >= 2
    ))
    data_produk = data_produk_baru(session, rentang[0].id_rentang_usia)
    data_stok = {
        "id_produk": ID_TIDAK_ADA,
        "kode_rak": "  UJI-STAF  ",
        "id_lokasi": 2,
        "stok_total": 6,
        "stok_disisihkan": 2,
        "batas_stok_minimum": 4,
        "biaya_rata_rata": "3500.1234",
    }
    uji_schema(data_produk, data_stok)

    baru = produk.tambah_produk(session, ProdukBaruIn.model_validate(data_produk))
    cek("tambah produk dengan SKU normal, teks rapi, dan status Dijual", (
        baru.sku == data_produk["sku"].upper() and baru.nama_produk == "Produk Uji Staff"
        and baru.merek == "Merek Uji" and baru.nama_kategori == "Kategori Uji"
        and baru.status_produk == "Dijual" and baru.jenis_kelamin_sasaran == "Semua"
    ))
    harus_gagal("SKU duplikat", produk.SKUSudahDipakai, produk.tambah_produk, session,
                ProdukBaruIn.model_validate(data_produk))
    data_hapus = data_produk | {"sku": sku_kosong(session)}
    harus_gagal(
        "Tambah dengan rentang usia tidak dikenal",
        produk.RentangUsiaTidakDitemukan, produk.tambah_produk, session,
        ProdukBaruIn.model_validate(data_hapus | {"id_rentang_usia": ID_TIDAK_ADA}),
    )
    harus_gagal("Ubah rentang usia tidak dikenal", produk.RentangUsiaTidakDitemukan,
                produk.ubah_produk, session, baru.id_produk,
                ProdukUbahIn(id_rentang_usia=ID_TIDAK_ADA))
    harus_gagal("Ubah produk tidak dikenal", produk.ProdukTidakDitemukan,
                produk.ubah_produk, session, ID_TIDAK_ADA, ProdukUbahIn())
    diubah = produk.ubah_produk(
        session, baru.id_produk,
        ProdukUbahIn(harga_jual=Decimal("70000.25"), status_produk="Tidak Dijual",
                     id_rentang_usia=rentang[1].id_rentang_usia),
    )
    cek("ubah harga, status, dan rentang usia dengan PATCH parsial", (
        diubah.harga_jual == Decimal("70000.25") and diubah.status_produk == "Tidak Dijual"
        and diubah.rentang_usia is rentang[1] and diubah.nama_produk == "Produk Uji Staff"
    ))
    cek("daftar produk internal menurut status dan merek",
        diubah in produk.daftar_produk(session, "Tidak Dijual", "Merek Uji"))

    akan_dihapus = produk.tambah_produk(session, ProdukBaruIn.model_validate(data_hapus))
    id_hapus = akan_dihapus.id_produk
    produk.hapus_produk(session, id_hapus)
    cek("hapus produk tanpa persediaan", session.get(Produk, id_hapus) is None)
    harus_gagal("Hapus produk tidak dikenal", produk.ProdukTidakDitemukan,
                produk.hapus_produk, session, id_hapus)

    data_stok["id_produk"] = baru.id_produk
    for judul, pengguna, perubahan, field in (
        ("Owner tanpa lokasi", owner, {"id_lokasi": None}, "id_lokasi"),
        ("Lokasi tidak dikenal", owner, {"id_lokasi": ID_TIDAK_ADA}, "id_lokasi"),
        ("Produk tidak dikenal", staff, {"id_produk": ID_TIDAK_ADA}, "id_produk"),
        ("Stok disisihkan melebihi total saat tambah", staff, {"stok_disisihkan": 7}, "stok_disisihkan"),
    ):
        error = harus_gagal(judul, persediaan.InputPersediaanTidakValid,
                            persediaan.tambah_persediaan, session, pengguna,
                            PersediaanBaruIn.model_validate(data_stok | perubahan))
        cek(f"field error {judul}", error.field == field)

    masukan_stok = PersediaanBaruIn.model_validate(data_stok)
    stok = persediaan.tambah_persediaan(session, staff, masukan_stok)
    stok_owner = persediaan.tambah_persediaan(session, owner, masukan_stok)
    respons = PersediaanOut.model_validate(stok)
    cek("staff menambah stok di lokasi token, dengan audit dan stok menipis tepat di batas", (
        stok.id_lokasi == 1 and stok.kode_rak == "UJI-STAF" and stok.diperbarui_oleh == staff.id_pengguna
        and respons.diperbarui_oleh == staff.nama_lengkap and respons.stok_tersedia == 4
        and respons.menipis and stok.biaya_rata_rata == Decimal("3500.1234")
    ))
    cek("owner menambah stok di lokasi pilihan",
        stok_owner.id_lokasi == 2 and stok_owner.diperbarui_oleh == owner.id_pengguna)
    harus_gagal("Posisi rak kembar", persediaan.PosisiSudahDipakai, persediaan.tambah_persediaan,
                session, staff, masukan_stok)
    harus_gagal("Hapus produk dengan persediaan", produk.ProdukPunyaStok,
                produk.hapus_produk, session, baru.id_produk)
    harus_gagal("Karyawan membaca persediaan", persediaan.AksesPersediaanDitolak,
                persediaan.daftar_persediaan, session, karyawan)
    hasil_staff = persediaan.daftar_persediaan(session, staff, id_lokasi=2, menipis=True)
    cek("filter menipis staff memakai lokasi token",
        stok in hasil_staff and all(p.id_lokasi == 1 for p in hasil_staff))
    cek("filter lokasi owner", stok_owner in persediaan.daftar_persediaan(session, owner, id_lokasi=2))

    harus_gagal("Staff mengubah persediaan lokasi lain", persediaan.AksesPersediaanDitolak,
                persediaan.ubah_persediaan, session, staff, stok_owner.id_persediaan,
                PersediaanUbahIn(stok_total=9))
    harus_gagal("Persediaan tidak dikenal", persediaan.PersediaanTidakDitemukan,
                persediaan.ubah_persediaan, session, staff, ID_TIDAK_ADA, PersediaanUbahIn())
    for perubahan in (PersediaanUbahIn(stok_total=1), PersediaanUbahIn(stok_disisihkan=7)):
        harus_gagal("PATCH stok melanggar nilai gabungan", persediaan.InputPersediaanTidakValid,
                    persediaan.ubah_persediaan, session, staff, stok.id_persediaan, perubahan)
    hasil = persediaan.ubah_persediaan(
        session, owner, stok.id_persediaan, PersediaanUbahIn(stok_total=9)
    )
    respons = PersediaanOut.model_validate(hasil)
    cek("PATCH stok mempertahankan nilai lain dan mengganti pengubah",
        respons.stok_total == 9 and respons.stok_disisihkan == 2
        and respons.stok_tersedia == 7 and not respons.menipis
        and hasil.diperbarui_oleh == owner.id_pengguna and respons.diperbarui_oleh == owner.nama_lengkap)


def uji_bentrok_database(session: Session) -> None:
    """Lewati pengecekan awal supaya constraint DB menjadi lapisan terakhir."""
    contoh = session.scalar(select(Produk).order_by(Produk.id_produk))
    data = data_produk_baru(session, contoh.id_rentang_usia) | {"sku": contoh.sku}
    with patch("app.dao.produk.cari_by_sku", return_value=None):
        harus_gagal("SKU duplikat ditolak constraint DB", produk.SKUSudahDipakai,
                    produk.tambah_produk, session, ProdukBaruIn.model_validate(data))

    stok = session.scalar(select(Persediaan).order_by(Persediaan.id_persediaan))
    owner = cari_by_nama_login(session, "fajar.owner")
    masukan = PersediaanBaruIn(
        id_lokasi=stok.id_lokasi, id_produk=stok.id_produk, kode_rak=stok.kode_rak,
        stok_total=0, stok_disisihkan=0, batas_stok_minimum=0, biaya_rata_rata=Decimal(0),
    )
    with patch("app.dao.persediaan.cari_posisi", return_value=None):
        harus_gagal("Posisi kembar ditolak constraint DB", persediaan.PosisiSudahDipakai,
                    persediaan.tambah_persediaan, session, owner, masukan)


def main() -> None:
    engine = get_engine()
    with Session(engine) as session:
        awal = jumlah_baris(session)
        session.commit = session.flush
        try:
            uji_service(session)
            session.rollback()
            uji_bentrok_database(session)
        finally:
            session.rollback()
            with Session(engine) as verifikasi:
                akhir = jumlah_baris(verifikasi)
            cetak_rollback(awal, akhir)
    if awal != akhir:
        raise SystemExit(1)


if __name__ == "__main__":
    try:
        main()
    except Exception as error:
        raise SystemExit(f"Skrip gagal ({type(error).__name__}).") from None
