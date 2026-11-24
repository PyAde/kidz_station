import sys
from datetime import date

from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.database import get_engine
from app.core.telepon import normalisasi_telepon
from app.dao.pelanggan import (
    ambil_pelanggan,
    cari_by_nomor_member,
    cari_by_telepon,
    tambah_pelanggan,
)
from app.models import Pelanggan

ID_TIDAK_ADA = 9999
MEMBER_UJI = "CEK-DAO-0001"
TELEPON_UJI = "089999999999"


def _tanda(benar: bool) -> str:
    return "OK" if benar else "TIDAK SESUAI"


def _format_dengan_pemisah(telepon: str) -> str:
    """081200000001 -> 0812-0000-0001, meniru ketikan kasir."""
    return f"{telepon[:4]}-{telepon[4:8]}-{telepon[8:]}"


def cek_baca(session: Session, semua: list[Pelanggan]) -> None:
    print("1. ambil_pelanggan (berdasarkan id):")
    for p in semua:
        hasil = ambil_pelanggan(session, p.id_pelanggan)
        print(
            f"  id {p.id_pelanggan:>3} -> "
            f"{hasil.nama_pelanggan if hasil else 'None':<20} "
            f"[{_tanda(hasil is not None and hasil.id_pelanggan == p.id_pelanggan)}]"
        )
    print(f"  id {ID_TIDAK_ADA} -> {ambil_pelanggan(session, ID_TIDAK_ADA)}  (harapan: None)")

    print("\n2. cari_by_nomor_member:")
    for p in semua:
        hasil = cari_by_nomor_member(session, p.nomor_member)
        print(
            f"  {p.nomor_member:<15} -> "
            f"{hasil.nama_pelanggan if hasil else 'None':<20} "
            f"status {p.status_member:<8} poin {p.saldo_poin:>5}  "
            f"[{_tanda(hasil is not None and hasil.id_pelanggan == p.id_pelanggan)}]"
        )
    print(f"  'TIDAK-ADA' -> {cari_by_nomor_member(session, 'TIDAK-ADA')}  (harapan: None)")

    print("\n3. cari_by_telepon (DAO mencocokkan persis; normalisasi tugas service):")
    for p in semua:
        persis = cari_by_telepon(session, p.no_telepon)
        ketikan = _format_dengan_pemisah(p.no_telepon)
        mentah = cari_by_telepon(session, ketikan)
        try:
            dirapikan = cari_by_telepon(session, normalisasi_telepon(ketikan))
        except ValueError:
            dirapikan = None
        print(
            f"  {p.no_telepon:<13} persis={'ketemu' if persis else 'None':<6}  "
            f"{ketikan!r} mentah={'ketemu' if mentah else 'None':<6} "
            f"dinormalisasi={'ketemu' if dirapikan else 'None':<6} "
            f"[{_tanda(persis is not None and dirapikan is not None)}]"
        )
    print(f"  {TELEPON_UJI!r} -> {cari_by_telepon(session, TELEPON_UJI)}  (harapan: None)")


def cek_tambah(session: Session, contoh: Pelanggan) -> None:
    """Uji tambah_pelanggan. Pemanggil WAJIB rollback sesudahnya."""
    print("\n4. tambah_pelanggan (di dalam transaksi yang akan di-rollback):")

    if cari_by_nomor_member(session, MEMBER_UJI) or cari_by_telepon(session, TELEPON_UJI):
        print(f"  Dilewati: {MEMBER_UJI} atau {TELEPON_UJI} sudah ada di database.")
        return

    baru = tambah_pelanggan(
        session,
        Pelanggan(
            nomor_member=MEMBER_UJI,
            nama_pelanggan="Member Uji DAO",
            no_telepon=TELEPON_UJI,
            tanggal_daftar=date.today(),
        ),
    )

    print(
        f"  Setelah flush: id={baru.id_pelanggan}, status={baru.status_member!r}, "
        f"saldo_poin={baru.saldo_poin}  "
        f"[{_tanda(baru.status_member == 'aktif' and baru.saldo_poin == 0)}]"
    )
    ketemu = cari_by_telepon(session, TELEPON_UJI)
    print(
        "  Terlihat oleh query di session yang sama: "
        f"{'ya' if ketemu else 'tidak'}  [{_tanda(ketemu is baru)}]"
    )


    kasus = [
        ("nomor_member duplikat", contoh.nomor_member, "089999999998", "uq_pelanggan_member"),
        ("no_telepon duplikat", "CEK-DAO-0002", contoh.no_telepon, "uq_pelanggan_telepon"),
    ]
    for judul, nomor, telepon, constraint in kasus:
        try:
            with session.begin_nested():
                tambah_pelanggan(
                    session,
                    Pelanggan(
                        nomor_member=nomor,
                        nama_pelanggan="Member Uji Duplikat",
                        no_telepon=telepon,
                        tanggal_daftar=date.today(),
                    ),
                )
            print(f"  {judul}: DITERIMA  [TIDAK SESUAI, harapan ditolak {constraint}]")
        except IntegrityError as galat:
            pesan = str(galat.orig)
            print(f"  {judul}: ditolak  [{_tanda(constraint in pesan)}]")


def main() -> None:
    uji_tambah = "--uji-tambah" in sys.argv[1:]
    engine = get_engine()
    try:
        with Session(engine) as session:
            semua = list(session.scalars(select(Pelanggan).order_by(Pelanggan.id_pelanggan)))
            if not semua:
                print("Tabel pelanggan belum berisi data.")
                return

            cek_baca(session, semua)

            if uji_tambah:
                try:
                    cek_tambah(session, semua[0])
                finally:
                    session.rollback()
                sisa = cari_by_nomor_member(session, MEMBER_UJI)
                print(
                    f"\n  Setelah rollback, {MEMBER_UJI} di database: "
                    f"{'MASIH ADA' if sisa else 'tidak ada'}  [{_tanda(sisa is None)}]"
                )
            else:
                print("\n(tambah_pelanggan tidak diuji; jalankan dengan --uji-tambah)")
    finally:
        engine.dispose()


if __name__ == "__main__":
    main()
