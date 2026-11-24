"""Cek fungsi baca di app/dao/persediaan.py terhadap database lokal.

Jalankan dari folder backend:
    python -m app.checks.dao.check_persediaan_dao

Skrip ini hanya membaca. Bagian kunci_persediaan memakai SELECT ... FOR UPDATE,
lalu transaksi di-rollback sehingga kunci baris langsung dilepas tanpa perubahan data.
Hasil DAO dibandingkan dengan perhitungan ulang di Python dari semua baris persediaan.
"""

from sqlalchemy import inspect, select
from sqlalchemy.orm import Session

from app.core.database import get_engine
from app.dao.persediaan import (
    STOK_TERSEDIA,
    ambil_persediaan,
    daftar_per_lokasi,
    daftar_stok_menipis,
    kunci_persediaan,
    sumber_lokasi,
)
from app.models import Lokasi, Persediaan

ID_TIDAK_ADA = 9999


def _tanda(benar: bool) -> str:
    return "OK" if benar else "TIDAK SESUAI"


def _ids(daftar: list[Persediaan]) -> list[int]:
    return [p.id_persediaan for p in daftar]


def _baris(p: Persediaan) -> str:
    return (
        f"id {p.id_persediaan:>3}  lokasi {p.id_lokasi:>2}  produk {p.id_produk:>3}  "
        f"rak {p.kode_rak:<6} total {p.stok_total:>4}  disisihkan {p.stok_disisihkan:>3}  "
        f"tersedia {p.stok_tersedia:>4}  batas {p.batas_stok_minimum:>3}"
    )


def _sudah_dimuat(objek: object, relasi: str) -> bool:
    """True jika relasi sudah dimuat (selectinload), bukan menunggu lazy load."""
    return relasi not in inspect(objek).unloaded


def cek_stok_tersedia(session: Session, semua: list[Persediaan]) -> None:
    print("0. Ekspresi STOK_TERSEDIA (SQL) vs properti stok_tersedia (Python):")
    dari_sql = {
        id_persediaan: tersedia
        for id_persediaan, tersedia in session.execute(
            select(Persediaan.id_persediaan, STOK_TERSEDIA)
        )
    }
    for p in semua:
        print(f"  {_baris(p)}  sql={dari_sql[p.id_persediaan]:>4} "
              f"[{_tanda(dari_sql[p.id_persediaan] == p.stok_tersedia)}]")


def cek_ambil(session: Session, semua: list[Persediaan]) -> None:
    print("\n1. ambil_persediaan:")
    for p in semua:
        hasil = ambil_persediaan(session, p.id_persediaan)
        if hasil is None:
            print(f"  id {p.id_persediaan:>3} -> None  [TIDAK SESUAI]")
            continue
        dimuat = _sudah_dimuat(hasil, "produk") and _sudah_dimuat(hasil, "lokasi")
        print(f"  id {p.id_persediaan:>3} -> {hasil.produk.nama_produk[:25]:<25} "
              f"di {hasil.lokasi.kode_lokasi:<6} ({hasil.lokasi.jenis_lokasi:<6}) "
              f"relasi dimuat={'ya' if dimuat else 'tidak'} "
              f"[{_tanda(hasil is p and dimuat)}]")
    print(f"  id {ID_TIDAK_ADA} -> {ambil_persediaan(session, ID_TIDAK_ADA)}  (harapan: None)")


def cek_per_lokasi(
    session: Session, semua: list[Persediaan], semua_lokasi: list[Lokasi]
) -> None:
    print("\n2. daftar_per_lokasi (urut kode_rak lalu id_produk):")
    for lokasi in semua_lokasi:
        hasil = daftar_per_lokasi(session, lokasi.id_lokasi)
        harapan = sorted(
            (p for p in semua if p.id_lokasi == lokasi.id_lokasi),
            key=lambda p: (p.kode_rak.casefold(), p.id_produk),
        )
        print(f"  {lokasi.kode_lokasi:<6} {lokasi.jenis_lokasi:<6} -> {len(hasil)} baris "
              f"{_ids(hasil)}  (harapan {_ids(harapan)}) "
              f"[{_tanda(_ids(hasil) == _ids(harapan))}]")
    print(f"  lokasi {ID_TIDAK_ADA} -> {daftar_per_lokasi(session, ID_TIDAK_ADA)}  (harapan: [])")


def cek_sumber(session: Session, semua: list[Persediaan]) -> None:
    print("\n3. sumber_lokasi (hanya stok tersedia > 0, urut tersedia terbanyak lalu rak):")
    pasangan = sorted({(p.id_lokasi, p.id_produk) for p in semua})
    for id_lokasi, id_produk in pasangan:
        hasil = sumber_lokasi(session, id_lokasi, id_produk)
        harapan = sorted(
            (
                p for p in semua
                if p.id_lokasi == id_lokasi and p.id_produk == id_produk and p.stok_tersedia > 0
            ),
            key=lambda p: (-p.stok_tersedia, p.kode_rak.casefold()),
        )
        print(f"  lokasi {id_lokasi:>2}, produk {id_produk:>3} -> {_ids(hasil)} "
              f"(harapan {_ids(harapan)}) [{_tanda(_ids(hasil) == _ids(harapan))}]")

    habis = [p for p in semua if p.stok_tersedia <= 0]
    if habis:
        for p in habis:
            hasil = sumber_lokasi(session, p.id_lokasi, p.id_produk)
            ikut = p.id_persediaan in _ids(hasil)
            print(f"  baris habis id {p.id_persediaan} ikut terpilih? "
                  f"{'ya' if ikut else 'tidak'} [{_tanda(not ikut)}]")
    else:
        print("  Catatan: belum ada baris dengan stok tersedia 0, "
              "jadi penyaringan 'tersedia > 0' belum benar-benar teruji.")

    rak_ganda = len(pasangan) < len(semua)
    if not rak_ganda:
        print("  Catatan: setiap produk hanya ada di satu rak per lokasi, "
              "jadi urutan antarrak belum benar-benar teruji.")


def cek_menipis(
    session: Session, semua: list[Persediaan], semua_lokasi: list[Lokasi]
) -> None:
    print("\n4. daftar_stok_menipis (tersedia <= batas_stok_minimum):")
    hasil = daftar_stok_menipis(session)
    harapan = sorted(
        (p for p in semua if p.stok_tersedia <= p.batas_stok_minimum),
        key=lambda p: (p.id_lokasi, p.kode_rak.casefold()),
    )
    print(f"  semua lokasi -> {_ids(hasil)}  (harapan {_ids(harapan)}) "
          f"[{_tanda(_ids(hasil) == _ids(harapan))}]")
    for p in hasil:
        print(f"    {_baris(p)}  {p.produk.nama_produk[:20]} @ {p.lokasi.kode_lokasi}")

    for lokasi in semua_lokasi:
        per_lokasi = daftar_stok_menipis(session, lokasi.id_lokasi)
        harapan_lokasi = [p for p in harapan if p.id_lokasi == lokasi.id_lokasi]
        print(f"  {lokasi.kode_lokasi:<6} -> {_ids(per_lokasi)} "
              f"(harapan {_ids(harapan_lokasi)}) "
              f"[{_tanda(_ids(per_lokasi) == _ids(harapan_lokasi))}]")

    pas_batas = [p for p in semua if p.stok_tersedia == p.batas_stok_minimum]
    if pas_batas:
        print(f"  Baris tepat di batas (tersedia == batas) ikut dihitung menipis: "
              f"{_ids(pas_batas)}")


def cek_kunci(session: Session, semua: list[Persediaan]) -> None:
    print("\n5. kunci_persediaan (SELECT ... FOR UPDATE, lalu rollback):")
    try:
        for p in semua:
            stok_sebelum = p.stok_total
            hasil = kunci_persediaan(session, p.id_persediaan)
            sesuai = hasil is p and hasil.stok_total == stok_sebelum
            print(f"  id {p.id_persediaan:>3} -> "
                  f"{'terkunci, stok_total ' + str(hasil.stok_total) if hasil else 'None'} "
                  f"[{_tanda(sesuai)}]")
        print(f"  id {ID_TIDAK_ADA} -> {kunci_persediaan(session, ID_TIDAK_ADA)}  (harapan: None)")
        print(f"  Perubahan tertunda di session: {len(session.dirty) + len(session.new)} "
              f"[{_tanda(not session.dirty and not session.new)}]")
    finally:
        session.rollback()
        print("  Transaksi di-rollback; kunci baris sudah dilepas.")
    print("  Catatan: skrip ini hanya memastikan query berjalan. Perilaku menunggu "
          "kunci saat dua kasir bersamaan perlu diuji dengan dua koneksi.")


def main() -> None:
    engine = get_engine()
    try:
        with Session(engine) as session:
            semua = list(
                session.scalars(select(Persediaan).order_by(Persediaan.id_persediaan))
            )
            if not semua:
                print("Tabel persediaan belum berisi data.")
                return
            semua_lokasi = list(session.scalars(select(Lokasi).order_by(Lokasi.id_lokasi)))

            cek_stok_tersedia(session, semua)
            cek_ambil(session, semua)
            cek_per_lokasi(session, semua, semua_lokasi)
            cek_sumber(session, semua)
            cek_menipis(session, semua, semua_lokasi)
            cek_kunci(session, semua)
    finally:
        engine.dispose()


if __name__ == "__main__":
    main()
