"""Cek laporan melalui TestClient. Siapkan password akun dummy pada terminal."""

from getpass import GetPassWarning

from fastapi.testclient import TestClient
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.checks.api.check_api_member import login
from app.core.database import get_engine
from app.main import app
from app.models import Transaksi
from app.models.session import get_db

URL = "/api/internal/laporan"
LAPORAN = ("produk-terlaris", "penjualan", "kategori", "stok-menipis", "pegawai")


def uji(client: TestClient, penjualan_per_lokasi: list) -> bool:
    lulus = True

    def catat(kasus, respons, status, syarat=True):
        nonlocal lulus
        cocok = respons.status_code == status and syarat
        lulus &= cocok
        print(f"{kasus} | {status} | {respons.status_code} | {'OK' if cocok else 'GAGAL'}")

    print("Kasus | Diharapkan | Didapat | Hasil")
    catat("Tanpa token", client.get(f"{URL}/penjualan"), 401)
    for akun in ("gita.tk01", "hadi.tk01"):
        headers = login(client, akun)
        catat(f"Akses {akun}", client.get(f"{URL}/penjualan", headers=headers), 403)

    owner = login(client, "fajar.owner")
    transaksi_semua = None
    for nama in LAPORAN:
        respons = client.get(f"{URL}/{nama}", headers=owner)
        data = respons.json()
        catat(f"Owner {nama}", respons, 200, isinstance(data, list))
        if nama == "penjualan" and isinstance(data, list):
            transaksi_semua = sum(baris["jumlah_transaksi"] for baris in data)

    for nama, params in (
        ("penjualan", {"dari": "2026-11-30", "sampai": "2026-11-01"}),
        ("penjualan", {"dari": "2026-11-01T00:00:00"}),
        ("penjualan", {"per": "minggu"}),
        ("produk-terlaris", {"batas": 100}),
    ):
        catat(f"Validasi {nama} {params}", client.get(f"{URL}/{nama}", params=params, headers=owner), 422)

    for lokasi, jumlah in penjualan_per_lokasi:
        respons = client.get(f"{URL}/penjualan", params={"id_lokasi": lokasi}, headers=owner)
        data = respons.json()
        didapat = sum(baris["jumlah_transaksi"] for baris in data) if isinstance(data, list) else None
        beda = transaksi_semua is not None and (jumlah < transaksi_semua) == (didapat != transaksi_semua)
        catat(f"Filter lokasi {lokasi}: {didapat}/{jumlah} transaksi", respons, 200, didapat == jumlah and beda)
    return lulus


def main() -> int:
    with Session(get_engine()) as session:
        per_lokasi = session.execute(
            select(Transaksi.id_lokasi, func.count())
            .where(Transaksi.status_transaksi == "selesai", Transaksi.deleted_at.is_(None))
            .group_by(Transaksi.id_lokasi)
        ).all()
        app.dependency_overrides[get_db] = lambda: session
        try:
            with TestClient(app, raise_server_exceptions=False) as client:
                return int(not uji(client, [*per_lokasi, (-1, 0)]))
        finally:
            app.dependency_overrides.pop(get_db, None)
            session.rollback()


if __name__ == "__main__":
    try:
        raise SystemExit(main())
    except GetPassWarning:
        raise SystemExit("Gunakan terminal yang mendukung prompt password tersembunyi.") from None
    except Exception as error:
        raise SystemExit(f"Skrip gagal ({type(error).__name__}).") from None
