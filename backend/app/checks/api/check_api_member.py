from __future__ import annotations

import re
import warnings
from dataclasses import dataclass
from getpass import GetPassWarning, getpass
from importlib.util import find_spec
from typing import TYPE_CHECKING

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.database import get_engine
from app.dao.pelanggan import hitung_pelanggan
from app.models.transaksi import Transaksi
from app.models.session import get_db
from app.schemas.member import DaftarMemberOut, MemberOut

if TYPE_CHECKING:
    from fastapi.testclient import TestClient
    from httpx2 import Response


URL_MEMBER = "/api/internal/member"
BATAS_DEFAULT = 50


@dataclass
class Hasil:
    kasus: str
    diharapkan: str
    didapat: str
    lulus: bool
    detail: object = None


def objek_json(respons: Response) -> dict:
    try:
        isi = respons.json()
    except ValueError:
        return {}
    return isi if isinstance(isi, dict) else {}


def login(client: TestClient, nama_login: str) -> dict[str, str]:
    with warnings.catch_warnings():
        warnings.simplefilter("error", GetPassWarning)
        password = getpass(f"Password {nama_login}: ")
    respons = client.post(
        "/api/auth/login", json={"nama_login": nama_login, "password": password}
    )
    if respons.status_code != 200:
        raise SystemExit(f"Login {nama_login} gagal (HTTP {respons.status_code}).")
    token = objek_json(respons).get("access_token")
    if not isinstance(token, str) or not token:
        raise SystemExit(f"Respons login {nama_login} tidak berisi token akses yang valid.")
    return {"Authorization": f"Bearer {token}"}


def uji_member(
    client: TestClient, jumlah_awal: int, id_bertransaksi: int | None = None
) -> list[Hasil]:
    hasil = []

    def catat(
        kasus: str,
        respons: Response,
        status: int,
        syarat: str = "",
        isi_sesuai: bool = True,
        ringkasan: str = "",
    ) -> None:
        lulus = respons.status_code == status and isi_sesuai
        hasil.append(
            Hasil(
                kasus,
                f"{status}{syarat}",
                f"{respons.status_code}{ringkasan}",
                lulus,
                None if lulus else objek_json(respons).get("detail"),
            )
        )

    catat("Daftar tanpa login", client.get(URL_MEMBER), 401)
    staff = login(client, "hadi.tk01")
    catat("Daftar sebagai staff", client.get(URL_MEMBER, headers=staff), 403)
    karyawan = login(client, "gita.tk01")

    respons_daftar = client.get(URL_MEMBER, headers=karyawan)
    daftar = objek_json(respons_daftar)
    total = daftar.get("total")
    data = daftar.get("data")
    jumlah_item = len(data) if isinstance(data, list) else 0
    item_diharapkan = min(jumlah_awal, BATAS_DEFAULT)
    catat(
        "Daftar sebagai karyawan",
        respons_daftar,
        200,
        f", total {jumlah_awal}, item {item_diharapkan} (> 0)",
        type(total) is int and total == jumlah_awal and jumlah_item == item_diharapkan > 0,
        f", total {total if type(total) is int else 'tidak valid'}, item {jumlah_item}",
    )
    catat(
        "Batas daftar 500",
        client.get(URL_MEMBER, params={"batas": 500}, headers=karyawan),
        422,
    )

    respons_cari = client.get(
        f"{URL_MEMBER}/cari", params={"kata_kunci": "M-0001"}, headers=karyawan
    )
    nomor_cocok = objek_json(respons_cari).get("nomor_member") == "M-0001"
    catat(
        "Cari nomor member",
        respons_cari,
        200,
        ", M-0001",
        nomor_cocok,
        ", M-0001" if nomor_cocok else ", nomor tidak cocok",
    )
    catat(
        "Cari telepon 0899",
        client.get(f"{URL_MEMBER}/cari", params={"kata_kunci": "0899"}, headers=karyawan),
        404,
    )

    def daftar_baru(nama: str, telepon: str) -> Response:
        return client.post(
            URL_MEMBER, headers=karyawan, json={"nama_pelanggan": nama, "no_telepon": telepon}
        )

    catat("Daftar telepon duplikat", daftar_baru("Uji", "081200000001"), 409)
    catat("Daftar telepon tidak valid", daftar_baru("Uji", "0712345678"), 422)
    respons_baru = daftar_baru("Komang Ayu Lestari", "081277778888")
    baru = objek_json(respons_baru)
    nomor = baru.get("nomor_member")
    saldo = baru.get("saldo_poin")
    pemeriksaan = {
        "nomor M-dddd": isinstance(nomor, str) and re.fullmatch(r"M-[0-9]{4}", nomor) is not None,
        "status aktif": baru.get("status_member") == "aktif",
        "saldo 0": type(saldo) is int and saldo == 0,
    }
    salah = [nama for nama, cocok in pemeriksaan.items() if not cocok]
    catat(
        "Daftar member baru",
        respons_baru,
        201,
        ", nomor M-dddd, status aktif, saldo 0",
        not salah,
        f", gagal pada {', '.join(salah)}" if salah else ", isi sesuai",
    )

    field_member = MemberOut.model_fields.keys() - {"password_hash"}

    def field_member_valid(member: object) -> bool:
        return isinstance(member, dict) and bool(member) and member.keys() <= field_member

    daftar_valid = (
        respons_daftar.status_code == 200
        and daftar.keys() <= DaftarMemberOut.model_fields.keys() - {"password_hash"}
        and isinstance(data, list)
        and bool(data)
        and all(field_member_valid(member) for member in data)
    )
    baru_valid = respons_baru.status_code == 201 and field_member_valid(baru)
    hasil.append(
        Hasil(
            "Field respons No. 3 dan 9",
            "Sesuai MemberOut",
            f"No. 3 {'sesuai' if daftar_valid else 'gagal'}, No. 9 {'sesuai' if baru_valid else 'gagal'}",
            daftar_valid and baru_valid,
            {
                no: isi.get("detail")
                for no, valid, isi in ((3, daftar_valid, daftar), (9, baru_valid, baru))
                if not valid
            },
        )
    )

    id_baru = baru.get("id_pelanggan")
    url_baru = f"{URL_MEMBER}/{id_baru}"
    url_status = f"{url_baru}/status"
    catat("Ubah status sebagai staff",
          client.patch(url_status, headers=staff, json={"status_member": "nonaktif"}), 403)
    respons = client.patch(url_status, headers=karyawan, json={"status_member": "nonaktif"})
    catat("Nonaktifkan member", respons, 200, ", status nonaktif",
          objek_json(respons).get("status_member") == "nonaktif")
    respons = client.patch(url_status, headers=karyawan, json={"status_member": "nonaktif"})
    catat("Nonaktifkan lagi (tanpa perubahan)", respons, 200, ", status nonaktif",
          objek_json(respons).get("status_member") == "nonaktif")
    respons = client.patch(url_status, headers=karyawan, json={"status_member": "aktif"})
    catat("Aktifkan member lagi", respons, 200, ", status aktif",
          objek_json(respons).get("status_member") == "aktif")
    catat("Status tidak dikenal",
          client.patch(url_status, headers=karyawan, json={"status_member": "beku"}), 422)
    catat("Field selain status ditolak", client.patch(
        url_status, headers=karyawan, json={"status_member": "aktif", "saldo_poin": 999}), 422)
    catat("Ubah status member tidak ada", client.patch(
        f"{URL_MEMBER}/999999/status", headers=karyawan, json={"status_member": "aktif"}), 404)
    catat("Hapus member sebagai staff", client.delete(url_baru, headers=staff), 403)
    respons_hapus = client.delete(url_baru, headers=karyawan)
    catat("Hapus member tanpa transaksi", respons_hapus, 204, ", isi kosong",
          not respons_hapus.content)
    catat("Hapus member yang sudah dihapus", client.delete(url_baru, headers=karyawan), 404)
    catat("Hapus member id 0", client.delete(f"{URL_MEMBER}/0", headers=karyawan), 422)
    if id_bertransaksi is None:
        print("Catatan: belum ada nota bermember, kasus hapus member bertransaksi dilewati.")
    else:
        respons = client.delete(f"{URL_MEMBER}/{id_bertransaksi}", headers=karyawan)
        pesan = "Member sudah punya riwayat transaksi sehingga tidak dapat dihapus; nonaktifkan saja"
        catat("Hapus member yang punya transaksi", respons, 409, ", pesan riwayat",
              objek_json(respons).get("detail") == pesan)
    return hasil


def cetak_hasil(hasil: list[Hasil], awal: int, akhir: int) -> None:
    print("No | Kasus | Diharapkan | Didapat | OK/GAGAL")
    for no, baris in enumerate(hasil, start=1):
        status = "OK" if baris.lulus else "GAGAL"
        print(f"{no:>2} | {baris.kasus} | {baris.diharapkan} | {baris.didapat} | {status}")
    for no, baris in enumerate(hasil, start=1):
        if not baris.lulus:
            detail = baris.detail if baris.detail is not None else "tidak tersedia"
            print(f"Detail No. {no}: {detail}")
    status = "OK" if awal == akhir else "GAGAL"
    print(
        f"Lulus {sum(baris.lulus for baris in hasil)}/{len(hasil)} | "
        f"Pelanggan setelah rollback: {akhir} (sebelum uji: {awal}) [{status}]"
    )


def main() -> int:
    if find_spec("httpx2") is None and find_spec("httpx") is None:
        raise SystemExit("TestClient memerlukan httpx2 atau httpx di virtual environment backend.")

    from fastapi.testclient import TestClient

    from app.main import app

    engine = get_engine()
    try:
        with Session(engine) as session:
            awal = hitung_pelanggan(session)
            id_bertransaksi = session.scalar(
                select(Transaksi.id_pelanggan).where(Transaksi.id_pelanggan.is_not(None)).limit(1)
            )
            session.commit = session.flush
            app.dependency_overrides[get_db] = lambda: session
            try:
                with TestClient(app, raise_server_exceptions=False) as client:
                    hasil = uji_member(client, awal, id_bertransaksi)
            finally:
                session.rollback()
    finally:
        app.dependency_overrides.pop(get_db, None)

    with Session(engine) as verifikasi:
        akhir = hitung_pelanggan(verifikasi)
    cetak_hasil(hasil, awal, akhir)
    return 0 if awal == akhir and all(baris.lulus for baris in hasil) else 1


if __name__ == "__main__":
    try:
        raise SystemExit(main())
    except GetPassWarning:
        raise SystemExit("Jalankan dari terminal yang mendukung input password tersembunyi.") from None
    except Exception as error:
        raise SystemExit(f"Skrip gagal ({type(error).__name__}).") from None
