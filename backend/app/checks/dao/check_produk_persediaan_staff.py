"""Cek query internal dengan database lokal. Operasi tulis diuji dengan mock Session."""

from unittest.mock import call, create_autospec

from sqlalchemy import event, inspect, select
from sqlalchemy.orm import Session

from app.core.database import get_engine
from app.dao import persediaan, produk
from app.models import Persediaan, Produk


def cek(nama: str, cocok: bool, detail: str = "") -> None:
    print(f"[{'OK' if cocok else 'GAGAL'}] {nama}{detail}")
    if not cocok:
        raise SystemExit(1)


def cek_produk(session: Session) -> None:
    daftar = produk.daftar_produk_internal(session)
    cek(
        "daftar_produk_internal",
        bool(daftar)
        and all("rentang_usia" not in inspect(p).unloaded for p in daftar)
        and [p.id_produk for p in daftar]
        == list(session.scalars(select(Produk.id_produk).order_by(Produk.nama_produk))),
        f" ({len(daftar)} produk dengan rentang usia)",
    )
    contoh = daftar[0]
    cek("ambil_produk", produk.ambil_produk(session, contoh.id_produk) is contoh)
    cek("cari_by_sku", produk.cari_by_sku(session, contoh.sku) is contoh)
    for status in ("Dijual", "Tidak Dijual"):
        cek(
            f"daftar_produk_internal dengan status {status}",
            produk.daftar_produk_internal(session, status=status)
            == [p for p in daftar if p.status_produk == status],
        )

    rx78 = produk.daftar_produk_internal(session, cari="RX-78")
    cek("cari RX-78", bool(rx78))
    cek(
        "cari R_78 tidak mencocokkan RX-78",
        not set(rx78).intersection(produk.daftar_produk_internal(session, cari="R_78")),
    )
    pola_like = set(
        session.scalars(select(Produk).where(Produk.nama_produk.contains("RX_78")))
    )
    literal = set(produk.daftar_produk_internal(session, cari="RX_78"))
    cek(
        "cari RX_78 mengecualikan RX-78 yang cocok jika _ dipakai sebagai wildcard",
        bool(set(rx78) & pola_like - literal),
    )

    id_produk_berstok = set(session.scalars(select(Persediaan.id_produk)))
    cek(
        "produk_punya_stok",
        bool(id_produk_berstok)
        and all(
            produk.produk_punya_stok(session, p.id_produk) == (p.id_produk in id_produk_berstok)
            for p in daftar
        )
        and not produk.produk_punya_stok(session, 0),
    )


def cek_persediaan() -> None:
    jumlah_query = 0

    def hitung_query(*_args) -> None:
        nonlocal jumlah_query
        jumlah_query += 1

    engine = get_engine()
    with Session(engine) as session:
        event.listen(engine, "before_cursor_execute", hitung_query)
        try:
            semua = persediaan.daftar_persediaan_internal(session)
            relasi = [(p.produk.sku, p.lokasi.kode_lokasi, p.pengubah.nama_lengkap) for p in semua]
        finally:
            event.remove(engine, "before_cursor_execute", hitung_query)

        cek(
            "daftar_persediaan_internal dan akses ketiga relasi",
            bool(relasi) and jumlah_query == 4,
            f" ({len(semua)} baris, {jumlah_query} query, harapan 4)",
        )
        contoh = semua[0]
        lokasi = contoh.id_lokasi
        cek(
            "daftar_persediaan_internal dengan filter lokasi dan menipis",
            persediaan.daftar_persediaan_internal(session, lokasi, hanya_menipis=True)
            == [
                p for p in semua
                if p.id_lokasi == lokasi and p.stok_tersedia <= p.batas_stok_minimum
            ],
        )
        cek(
            "cari_posisi",
            persediaan.cari_posisi(session, lokasi, contoh.kode_rak, contoh.id_produk)
            is contoh,
        )


def cek_fungsi_tulis() -> None:
    session = create_autospec(Session, instance=True)
    for fungsi, operasi, objek in (
        (produk.tambah_produk, call.add, Produk()),
        (produk.hapus_produk, call.delete, Produk()),
        (persediaan.tambah_persediaan, call.add, Persediaan()),
    ):
        session.reset_mock()
        fungsi(session, objek)
        cek(
            fungsi.__name__, session.mock_calls == [operasi(objek), call.flush()],
            " (panggilan Session diperiksa dengan mock)",
        )


def main() -> None:
    with Session(get_engine()) as session:
        cek_produk(session)
    cek_persediaan()
    cek_fungsi_tulis()


if __name__ == "__main__":
    try:
        main()
    except Exception as error:
        raise SystemExit(f"Skrip gagal ({type(error).__name__}).") from None
