"""Cek fungsi di app/dao/transaksi.py terhadap database lokal.

Jalankan dari folder backend:
    python -m app.checks.dao.check_transaksi_dao

Skrip ini hanya membaca. Bagian kunci_transaksi memakai SELECT ... FOR UPDATE,
lalu transaksi di-rollback sehingga kunci baris langsung dilepas tanpa perubahan data.
Hasil DAO dibandingkan dengan perhitungan ulang di Python dari semua baris transaksi.
"""

from collections import defaultdict
from datetime import timedelta

from sqlalchemy import event, inspect, select
from sqlalchemy.engine import Engine
from sqlalchemy.orm import Session

from app.core.database import get_engine
from app.dao.transaksi import (
    ambil_nota_lengkap,
    cari_by_nomor_nota,
    daftar_transaksi,
    kunci_transaksi,
    nomor_baris_berikutnya,
    nomor_nota_terakhir,
)
from app.models import DetailTransaksi, Lokasi, Transaksi

ID_TIDAK_ADA = 9999
NOTA_TIDAK_ADA = "TIDAK-ADA-0000"
RELASI_NOTA = ("lokasi", "pelanggan", "metode_pembayaran", "daftar_detail", "daftar_promo")
STATUS = ("draft", "selesai", "dibatalkan")


def _tanda(benar: bool) -> str:
    return "OK" if benar else "TIDAK SESUAI"


def _ids(daftar: list[Transaksi]) -> list[int]:
    return [t.id_transaksi for t in daftar]


def _urut_terbaru(daftar: list[Transaksi]) -> list[Transaksi]:
    """Urutan yang diharapkan dari daftar_transaksi: tanggal terbaru, lalu id terbesar."""
    return sorted(daftar, key=lambda t: (t.tanggal_transaksi, t.id_transaksi), reverse=True)


def _awalan(nomor_nota: str) -> str:
    """TK01-20261110-0001 -> TK01-20261110-"""
    return nomor_nota.rsplit("-", 1)[0] + "-"


class PenghitungQuery:
    """Menghitung query SQL yang dikirim engine, untuk mendeteksi N+1."""

    def __init__(self, engine: Engine) -> None:
        self.engine = engine
        self.jumlah = 0

    def _catat(self, *_args: object) -> None:
        self.jumlah += 1

    def __enter__(self) -> "PenghitungQuery":
        event.listen(self.engine, "before_cursor_execute", self._catat)
        return self

    def __exit__(self, *_args: object) -> None:
        event.remove(self.engine, "before_cursor_execute", self._catat)


def cek_ambil(session: Session, semua: list[Transaksi]) -> None:
    print("1. ambil_nota_lengkap (relasi nota dimuat, nota terhapus tidak ikut):")
    for t in semua:
        hasil = ambil_nota_lengkap(session, t.id_transaksi)
        if t.deleted_at is not None:
            print(f"  id {t.id_transaksi:>3} (terhapus) -> {hasil}  [{_tanda(hasil is None)}]")
            continue
        if hasil is None:
            print(f"  id {t.id_transaksi:>3} -> None  [TIDAK SESUAI]")
            continue
        belum = inspect(hasil).unloaded & set(RELASI_NOTA)
        no_baris = [d.no_baris for d in hasil.daftar_detail]
        sesuai = hasil is t and not belum and no_baris == sorted(no_baris)
        member = hasil.pelanggan.nama_pelanggan if hasil.pelanggan else "nonmember"
        metode = hasil.metode_pembayaran.nama_metode if hasil.metode_pembayaran else "-"
        print(f"  id {t.id_transaksi:>3} {hasil.nomor_nota:<20} {hasil.status_transaksi:<10} "
              f"{hasil.lokasi.kode_lokasi:<5} {member[:15]:<15} {metode:<10} "
              f"{len(hasil.daftar_detail)} barang, {len(hasil.daftar_promo)} promo "
              f"[{_tanda(sesuai)}]")
        if belum:
            print(f"    relasi belum dimuat: {sorted(belum)}")
    print(f"  id {ID_TIDAK_ADA} -> {ambil_nota_lengkap(session, ID_TIDAK_ADA)}  (harapan: None)")


def cek_cari(session: Session, semua: list[Transaksi]) -> None:
    print("\n2. cari_by_nomor_nota:")
    for t in semua:
        hasil = cari_by_nomor_nota(session, t.nomor_nota)
        harapan = None if t.deleted_at is not None else t
        print(f"  {t.nomor_nota:<20} -> "
              f"{'id ' + str(hasil.id_transaksi) if hasil else 'None':<8} "
              f"[{_tanda(hasil is harapan)}]")
    print(f"  {NOTA_TIDAK_ADA!r} -> {cari_by_nomor_nota(session, NOTA_TIDAK_ADA)}  "
          "(harapan: None)")


def cek_daftar(
    session: Session, engine: Engine, aktif: list[Transaksi], semua_lokasi: list[Lokasi]
) -> None:
    print("\n3. daftar_transaksi (terbaru dulu, tanpa nota terhapus):")

    hasil = daftar_transaksi(session)
    harapan = _urut_terbaru(aktif)[:50]
    print(f"  tanpa filter -> {_ids(hasil)}  (harapan {_ids(harapan)}) "
          f"[{_tanda(_ids(hasil) == _ids(harapan))}]")

    with PenghitungQuery(engine) as hitung:
        for t in hasil:
            _ = (t.lokasi.kode_lokasi, t.pelanggan)
    print(f"  query tambahan saat membaca lokasi/member: {hitung.jumlah}  "
          f"[{_tanda(hitung.jumlah == 0)}]")

    for lokasi in semua_lokasi:
        per_lokasi = daftar_transaksi(session, id_lokasi=lokasi.id_lokasi)
        harapan = _urut_terbaru([t for t in aktif if t.id_lokasi == lokasi.id_lokasi])
        print(f"  lokasi {lokasi.kode_lokasi:<5} -> {_ids(per_lokasi)}  "
              f"(harapan {_ids(harapan)}) [{_tanda(_ids(per_lokasi) == _ids(harapan))}]")

    for status in STATUS:
        per_status = daftar_transaksi(session, status=status)
        harapan = _urut_terbaru([t for t in aktif if t.status_transaksi == status])
        print(f"  status {status:<10} -> {_ids(per_status)}  "
              f"(harapan {_ids(harapan)}) [{_tanda(_ids(per_status) == _ids(harapan))}]")

    if aktif:
        tanggal = sorted(t.tanggal_transaksi for t in aktif)
        dari, sampai = tanggal[0], tanggal[-1]
        rentang = daftar_transaksi(session, dari=dari, sampai=sampai)
        harapan = _urut_terbaru([t for t in aktif if dari <= t.tanggal_transaksi < sampai])
        print(f"  dari {dari} sampai {sampai} (sampai eksklusif) -> {_ids(rentang)}  "
              f"(harapan {_ids(harapan)}) [{_tanda(_ids(rentang) == _ids(harapan))}]")

        sampai_inklusif = sampai + timedelta(seconds=1)
        rentang = daftar_transaksi(session, dari=dari, sampai=sampai_inklusif)
        print(f"  sampai digeser 1 detik -> {len(rentang)} nota  (harapan {len(aktif)}) "
              f"[{_tanda(len(rentang) == len(aktif))}]")

    halaman: list[Transaksi] = []
    lewati = 0
    while True:
        bagian = daftar_transaksi(session, batas=2, lewati=lewati)
        if not bagian:
            break
        halaman.extend(bagian)
        lewati += 2
    gabungan = _ids(halaman)
    print(f"  pagination batas=2 digabung -> {gabungan}  "
          f"[{_tanda(gabungan == _ids(_urut_terbaru(aktif)))}]")

    for batas, lewati in ((0, 0), (5, -1)):
        try:
            daftar_transaksi(session, batas=batas, lewati=lewati)
            print(f"  batas={batas}, lewati={lewati} -> diterima  [TIDAK SESUAI]")
        except ValueError as galat:
            print(f"  batas={batas}, lewati={lewati} -> ValueError: {galat}  [OK]")


def cek_nomor_nota(session: Session, semua: list[Transaksi]) -> None:
    print("\n4. nomor_nota_terakhir (nota terhapus tetap dihitung):")
    per_awalan: dict[str, list[str]] = defaultdict(list)
    for t in semua:
        per_awalan[_awalan(t.nomor_nota)].append(t.nomor_nota)

    for awalan, daftar in sorted(per_awalan.items()):
        hasil = nomor_nota_terakhir(session, awalan)
        harapan = max(daftar)
        print(f"  {awalan:<16} -> {hasil}  (harapan {harapan}) [{_tanda(hasil == harapan)}]")

    print(f"  {'TIDAK-ADA-':<16} -> {nomor_nota_terakhir(session, 'TIDAK-ADA-')}  "
          "(harapan: None)")

    if semua:
        contoh = _awalan(semua[0].nomor_nota)
        for liar in (contoh[:3] + "_" + contoh[4:], contoh[:3] + "%"):
            cocok_harfiah = [n for t in semua if (n := t.nomor_nota).startswith(liar)]
            hasil = nomor_nota_terakhir(session, liar)
            harapan = max(cocok_harfiah) if cocok_harfiah else None
            print(f"  {liar!r:<18} -> {hasil}  (harapan {harapan}, "
                  f"'_'/'%' bukan wildcard) [{_tanda(hasil == harapan)}]")


def cek_nomor_baris(
    session: Session, semua: list[Transaksi], semua_detail: list[DetailTransaksi]
) -> None:
    print("\n5. nomor_baris_berikutnya (MAX(no_baris) + 1):")
    terbesar: dict[int, int] = defaultdict(int)
    for d in semua_detail:
        terbesar[d.id_transaksi] = max(terbesar[d.id_transaksi], d.no_baris)

    for t in semua:
        hasil = nomor_baris_berikutnya(session, t.id_transaksi)
        harapan = terbesar[t.id_transaksi] + 1
        print(f"  id {t.id_transaksi:>3} ({terbesar[t.id_transaksi]} baris) -> {hasil}  "
              f"(harapan {harapan}) [{_tanda(hasil == harapan)}]")
    hasil = nomor_baris_berikutnya(session, ID_TIDAK_ADA)
    print(f"  id {ID_TIDAK_ADA} -> {hasil}  (harapan 1) [{_tanda(hasil == 1)}]")

    if all(n <= 1 for n in terbesar.values()):
        print("  Catatan: setiap nota baru berisi paling banyak satu baris, "
              "jadi nomor setelah beberapa baris belum benar-benar teruji.")


def cek_kunci(session: Session, semua: list[Transaksi]) -> None:
    print("\n6. kunci_transaksi (SELECT ... FOR UPDATE, lalu rollback):")
    try:
        for t in semua:
            hasil = kunci_transaksi(session, t.id_transaksi)
            harapan = None if t.deleted_at is not None else t
            keterangan = f"terkunci, status {hasil.status_transaksi}" if hasil else "None"
            print(f"  id {t.id_transaksi:>3} -> {keterangan:<28} [{_tanda(hasil is harapan)}]")
        print(f"  id {ID_TIDAK_ADA} -> {kunci_transaksi(session, ID_TIDAK_ADA)}  "
              "(harapan: None)")
        print(f"  Perubahan tertunda di session: {len(session.dirty) + len(session.new)} "
              f"[{_tanda(not session.dirty and not session.new)}]")
    finally:
        session.rollback()
        print("  Transaksi di-rollback; kunci baris sudah dilepas.")
    print("  Catatan: skrip ini hanya memastikan query berjalan. Perilaku menunggu "
          "kunci saat dua pegawai membuka draft yang sama perlu diuji dengan dua koneksi.")


def main() -> None:
    engine = get_engine()
    try:
        with Session(engine) as session:
            semua = list(session.scalars(select(Transaksi).order_by(Transaksi.id_transaksi)))
            if not semua:
                print("Tabel transaksi belum berisi data.")
                return
            aktif = [t for t in semua if t.deleted_at is None]
            semua_lokasi = list(session.scalars(select(Lokasi).order_by(Lokasi.id_lokasi)))
            semua_detail = list(session.scalars(select(DetailTransaksi)))

            cek_ambil(session, semua)
            cek_cari(session, semua)
            cek_daftar(session, engine, aktif, semua_lokasi)
            cek_nomor_nota(session, semua)
            cek_nomor_baris(session, semua, semua_detail)
            cek_kunci(session, semua)

            if len(aktif) == len(semua):
                print("\nCatatan: belum ada nota terhapus (deleted_at terisi), jadi "
                      "penyaringan BELUM_DIHAPUS belum benar-benar teruji.")
    finally:
        engine.dispose()


if __name__ == "__main__":
    main()
