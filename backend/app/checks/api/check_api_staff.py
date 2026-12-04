from __future__ import annotations
from getpass import GetPassWarning
from importlib.util import find_spec
from typing import TYPE_CHECKING

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.checks.api.check_api_member import Hasil, login, objek_json
from app.checks.services.check_staff_service import (
    cetak_rollback,
    data_produk_baru,
    jumlah_baris,
)
from app.core.database import get_engine
from app.models import PenggunaInternal, Persediaan, RentangUsia
from app.models.session import get_db

if TYPE_CHECKING:
    from fastapi.testclient import TestClient
    from httpx2 import Response

URL_PRODUK = "/api/internal/produk"
URL_STOK = "/api/internal/persediaan"

FIELD_PRODUK = {
    "id_produk", "sku", "nama_produk", "merek", "nama_kategori",
    "jenis_kelamin_sasaran", "harga_jual", "status_produk", "rentang_usia",
}
FIELD_RENTANG = {"id_rentang_usia", "usia_awal", "usia_akhir"}
FIELD_STOK = {
    "id_persediaan", "id_lokasi", "kode_lokasi", "id_produk", "sku", "nama_produk",
    "kode_rak", "stok_total", "stok_disisihkan", "stok_tersedia", "batas_stok_minimum",
    "menipis", "diperbarui_pada", "diperbarui_oleh",
}


def daftar_json(respons: Response) -> list[dict] | None:
    try:
        isi = respons.json()
    except ValueError:
        return None
    if not isinstance(isi, list) or not all(isinstance(baris, dict) for baris in isi):
        return None
    return isi


def lolos_kontrak(data: object, field: set[str]) -> bool:
    if not isinstance(data, dict) or data.keys() != field:
        return False
    if field == FIELD_PRODUK:
        rentang = data["rentang_usia"]
        return (
            isinstance(data["harga_jual"], str)
            and isinstance(rentang, dict)
            and rentang.keys() == FIELD_RENTANG
        )
    stok = data["stok_total"] - data["stok_disisihkan"]
    return (
        data["stok_tersedia"] == stok
        and data["menipis"] is (stok <= data["batas_stok_minimum"])
        and isinstance(data["diperbarui_oleh"], str)
    )


def uji_staff(client: TestClient, session: Session) -> list[Hasil]:
    hasil = []
    respons_produk = []
    respons_stok = []
    stok_awal = list(
        session.execute(select(Persediaan.id_persediaan, Persediaan.id_lokasi, Persediaan.id_produk))
    )
    stok_lokasi_2 = next((baris for baris in stok_awal if baris.id_lokasi == 2), None)
    id_rentang = session.scalar(select(RentangUsia.id_rentang_usia).order_by(RentangUsia.id_rentang_usia))
    nama_hadi = session.scalar(
        select(PenggunaInternal.nama_lengkap).where(PenggunaInternal.nama_login == "hadi.tk01")
    )
    if stok_lokasi_2 is None or id_rentang is None or nama_hadi is None:
        raise SystemExit("Cek memerlukan stok lokasi 2, rentang usia, dan akun hadi.tk01.")

    def catat(
        kasus: str, respons: Response, kode: int, cocok: bool = True, syarat: str = ""
    ) -> None:
        hasil.append(Hasil(
            kasus,
            f"{kode} {syarat}".rstrip(),
            f"{respons.status_code} ({'isi sesuai' if cocok else 'isi berbeda'})" if syarat
            else str(respons.status_code),
            respons.status_code == kode and cocok,
        ))

    def catat_daftar(
        kasus: str, respons: Response, cocok: bool, syarat: str, kumpulan: list
    ) -> None:
        daftar = daftar_json(respons)
        kumpulan.append(daftar)
        catat(kasus, respons, 200, daftar is not None and cocok, syarat)

    catat("Produk tanpa token", client.get(URL_PRODUK), 401)
    catat("Persediaan tanpa token", client.get(URL_STOK), 401)
    karyawan = login(client, "gita.tk01")
    catat("Karyawan membaca produk", client.get(URL_PRODUK, headers=karyawan), 403)
    catat("Karyawan membaca persediaan", client.get(URL_STOK, headers=karyawan), 403)

    staff = login(client, "hadi.tk01")
    owner = login(client, "fajar.owner")
    gudang = login(client, "joko.gd01")

    respons = client.get(URL_PRODUK, headers=staff)
    daftar_awal = daftar_json(respons) or []
    catat_daftar("Staff membaca produk", respons, bool(daftar_awal), "ada produk", respons_produk)
    respons = client.get(URL_PRODUK, headers=staff, params={"cari": "RX-78"})
    pencarian = daftar_json(respons) or []
    catat_daftar("Cari produk RX-78", respons, bool(pencarian) and all(
        any("rx-78" in str(p.get(field, "")).casefold() for field in ("sku", "nama_produk", "merek"))
        for p in pencarian
    ), "hasil cocok", respons_produk)

    data = data_produk_baru(session, id_rentang)
    respons = client.post(URL_PRODUK, headers=staff, json=data)
    baru = objek_json(respons)
    respons_produk.append(baru)
    id_baru = baru.get("id_produk")
    catat("Staff menambah produk", respons, 201, type(id_baru) is int
          and baru.get("sku") == data["sku"].upper() and baru.get("status_produk") == "Dijual",
          "SKU normal dan status Dijual")
    respons = client.post(URL_PRODUK, headers=staff, json=data)
    catat("SKU kembar", respons, 409,
          objek_json(respons).get("detail") == "SKU sudah dipakai produk lain", "pesan SKU")
    respons = client.post(URL_PRODUK, headers=staff, json=data | {"sku": "X-99"})
    catat("Format SKU salah", respons, 422)
    url_baru = f"{URL_PRODUK}/{id_baru}"
    respons = client.patch(
        url_baru, headers=staff, json={"harga_jual": "41000.25", "status_produk": "Tidak Dijual"}
    )
    diubah = objek_json(respons)
    respons_produk.append(diubah)
    catat("Staff mengubah harga dan status", respons, 200, diubah.get("harga_jual") == "41000.25"
          and diubah.get("sku") == baru.get("sku") and diubah.get("status_produk") == "Tidak Dijual",
          "harga desimal dan status berubah")
    respons = client.get(URL_PRODUK, headers=staff, params={"status": "Tidak Dijual"})
    disaring = daftar_json(respons) or []
    catat_daftar("Filter status produk", respons, any(p.get("id_produk") == id_baru for p in disaring)
                 and all(p.get("status_produk") == "Tidak Dijual" for p in disaring),
                 "hanya Tidak Dijual", respons_produk)
    catat("PATCH dengan SKU", client.patch(url_baru, headers=staff, json={"sku": "AB-123"}), 422)
    catat("Karyawan menghapus produk", client.delete(url_baru, headers=karyawan), 403)
    respons = client.delete(url_baru, headers=staff)
    catat("Staff menghapus produk tanpa persediaan", respons, 204, not respons.content, "isi kosong")
    catat("Staff menghapus produk yang sudah dihapus", client.delete(url_baru, headers=staff), 404)
    pesan_stok = "Produk sudah punya stok atau transaksi; nonaktifkan saja"
    url_berstok = f"{URL_PRODUK}/{stok_lokasi_2.id_produk}"
    for nama, header in (("Staff", staff), ("Owner", owner)):
        respons = client.delete(url_berstok, headers=header)
        catat(f"{nama} menghapus produk dengan persediaan", respons, 409,
              objek_json(respons).get("detail") == pesan_stok, "pesan stok")

    def daftar_stok_lokasi(kasus: str, header: dict, lokasi: int, pilihan: int) -> None:
        respons = client.get(URL_STOK, headers=header, params={"id_lokasi": pilihan})
        daftar = daftar_json(respons) or []
        aktual = {p.get("id_persediaan") for p in daftar}
        diharapkan = {p.id_persediaan for p in stok_awal if p.id_lokasi == lokasi}
        cocok = bool(diharapkan) and aktual == diharapkan and all(p.get("id_lokasi") == lokasi for p in daftar)
        catat_daftar(kasus, respons, cocok, f"hanya lokasi {lokasi}", respons_stok)

    daftar_stok_lokasi("Hadi membaca persediaan dengan pilihan lokasi 2", staff, 1, 2)
    daftar_stok_lokasi("Joko membaca persediaan dengan pilihan lokasi 1", gudang, 4, 1)
    daftar_stok_lokasi("Owner membaca persediaan dengan pilihan lokasi 2", owner, 2, 2)

    data_stok = {
        "id_produk": stok_lokasi_2.id_produk,
        "kode_rak": f"UJI-{data['sku'].upper()}",
        "id_lokasi": 2,
        "stok_total": 6,
        "stok_disisihkan": 2,
        "batas_stok_minimum": 4,
        "biaya_rata_rata": "12000.1250",
    }
    respons = client.post(URL_STOK, headers=staff, json=data_stok)
    tambah_stok = objek_json(respons)
    respons_stok.append(tambah_stok)
    id_stok = tambah_stok.get("id_persediaan")
    catat("Hadi menambah persediaan", respons, 201, type(id_stok) is int
          and tambah_stok.get("id_lokasi") == 1 and tambah_stok.get("diperbarui_oleh") == nama_hadi,
          "lokasi 1 dan audit Hadi")
    respons = client.post(URL_STOK, headers=staff, json=data_stok)
    catat("Posisi kembar", respons, 409,
          objek_json(respons).get("detail") == "Produk ini sudah ada di rak tersebut", "pesan posisi")
    url_stok_baru = f"{URL_STOK}/{id_stok}"
    respons = client.patch(url_stok_baru, headers=staff, json={"stok_disisihkan": 7})
    detail = objek_json(respons).get("detail")
    catat("PATCH stok disisihkan melebihi total", respons, 422, isinstance(detail, list) and any(
        isinstance(e, dict) and e.get("loc") == ["body", "stok_disisihkan"]
        for e in detail
    ), "detail per field")
    respons = client.patch(
        f"{URL_STOK}/{stok_lokasi_2.id_persediaan}", headers=staff, json={"stok_total": 100}
    )
    catat("Hadi mencoba PATCH di lokasi 2", respons, 403)
    respons = client.patch(url_stok_baru, headers=staff, json={"stok_total": 7, "batas_stok_minimum": 5})
    stok_diubah = objek_json(respons)
    respons_stok.append(stok_diubah)
    catat("Hadi mengubah persediaan lokasinya", respons, 200,
          stok_diubah.get("stok_tersedia") == 5 and stok_diubah.get("menipis") is True,
          "tersedia 5 dan menipis")

    respons = client.get(URL_STOK, headers=owner)
    semua = daftar_json(respons) or []
    id_semua = {p.get("id_persediaan") for p in semua}
    catat_daftar("Owner membaca daftar tanpa lokasi", respons,
                 id_stok in id_semua and id_semua == {p.id_persediaan for p in stok_awal} | {id_stok},
                 "semua lokasi", respons_stok)
    respons = client.get(URL_STOK, headers=owner, params={"menipis": "true"})
    menipis = daftar_json(respons) or []
    id_menipis = {p.get("id_persediaan") for p in menipis}
    catat_daftar("Owner menyaring stok menipis", respons, id_stok in id_menipis and id_menipis == {
        p.get("id_persediaan") for p in semua if p.get("menipis") is True
    }, "stok tersedia <= batas", respons_stok)
    respons = client.post(
        URL_STOK, headers=owner, json={k: v for k, v in data_stok.items() if k != "id_lokasi"}
    )
    detail = objek_json(respons).get("detail")
    catat("Owner menambah persediaan tanpa lokasi", respons, 422, isinstance(detail, list) and any(
        isinstance(e, dict) and e.get("loc") == ["body", "id_lokasi"]
        for e in detail
    ), "detail per field")

    for nama, kumpulan, field in (
        ("Produk", respons_produk, FIELD_PRODUK),
        ("Persediaan", respons_stok, FIELD_STOK),
    ):
        cocok = all(
            all(lolos_kontrak(item, field) for item in (isi if isinstance(isi, list) else [isi]))
            for isi in kumpulan
        )
        hasil.append(Hasil(f"Field semua respons {nama}", "Field persis sesuai kontrak",
                           "Sesuai" if cocok else "Berbeda", cocok))
    return hasil


def main() -> int:
    if find_spec("httpx2") is None and find_spec("httpx") is None:
        raise SystemExit("TestClient memerlukan httpx2 atau httpx di virtual environment backend.")

    from fastapi.testclient import TestClient

    from app.main import app

    engine = get_engine()
    with Session(engine) as session:
        awal = jumlah_baris(session)
        session.commit = session.flush
        app.dependency_overrides[get_db] = lambda: session
        try:
            with TestClient(app, raise_server_exceptions=False) as client:
                hasil = uji_staff(client, session)
        finally:
            app.dependency_overrides.pop(get_db, None)
            session.rollback()
            with Session(engine) as verifikasi:
                akhir = jumlah_baris(verifikasi)
            print("No | Kasus | Diharapkan | Didapat | OK/GAGAL")
            for no, baris in enumerate(locals().get("hasil", []), start=1):
                status = "OK" if baris.lulus else "GAGAL"
                print(f"{no:>2} | {baris.kasus} | {baris.diharapkan} | {baris.didapat} | {status}")
            cetak_rollback(awal, akhir)

    return 0 if awal == akhir and all(baris.lulus for baris in hasil) else 1


if __name__ == "__main__":
    try:
        raise SystemExit(main())
    except GetPassWarning:
        raise SystemExit("Jalankan dari terminal yang mendukung input password tersembunyi.") from None
    except Exception as error:
        raise SystemExit(f"Skrip gagal ({type(error).__name__}).") from None
