import re
from datetime import date

from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.telepon import normalisasi_telepon
from app.dao.pelanggan import (
    cari_by_nomor_member,
    cari_by_telepon,
    daftar_pelanggan,
    hapus_pelanggan,
    hitung_pelanggan,
    kunci_pelanggan,
    nomor_member_terakhir,
    pelanggan_punya_transaksi,
    tambah_pelanggan,
    ubah_status_pelanggan,
)
from app.models.pelanggan import Pelanggan  
from app.schemas.member import MemberBaruIn

POLA_TELEPON = re.compile(r"08\d{8,11}")          
POLA_NOMOR_MEMBER = re.compile(r"M-\d{4,}", re.IGNORECASE)
MAKS_PERCOBAAN = 3


class MemberTidakDitemukan(Exception):
    pass


class TeleponTidakValid(Exception):
    pass


class TeleponSudahTerdaftar(Exception):
    pass


class TanggalLahirTidakValid(Exception):
    pass


class MemberPunyaTransaksi(Exception):
    pass


def _rapikan_telepon(teks: str) -> str:
    try:
        hasil = normalisasi_telepon(teks)
    except ValueError as e:
        raise TeleponTidakValid() from e
    if not POLA_TELEPON.fullmatch(hasil):
        raise TeleponTidakValid()
    return hasil


def cari_member(session: Session, kata_kunci: str) -> Pelanggan:
    kata_kunci = kata_kunci.strip()
    if POLA_NOMOR_MEMBER.fullmatch(kata_kunci):
        pelanggan = cari_by_nomor_member(session, kata_kunci.upper())
    else:
        try:
            pelanggan = cari_by_telepon(session, _rapikan_telepon(kata_kunci))
        except TeleponTidakValid:
            pelanggan = None
    if pelanggan is None:
        raise MemberTidakDitemukan()
    return pelanggan


def daftar_member(session: Session, batas: int, offset: int) -> tuple[list[Pelanggan], int]:
    return daftar_pelanggan(session, batas, offset), hitung_pelanggan(session)


def _nomor_berikutnya(session: Session) -> str:
    terakhir = nomor_member_terakhir(session)
    angka = int(terakhir.removeprefix("M-")) if terakhir else 0
    return f"M-{angka + 1:04d}"


def daftar_member_baru(session: Session, data: MemberBaruIn) -> Pelanggan:
    telepon = _rapikan_telepon(data.no_telepon)
    if data.tanggal_lahir and data.tanggal_lahir > date.today():
        raise TanggalLahirTidakValid()
    if cari_by_telepon(session, telepon) is not None:
        raise TeleponSudahTerdaftar()

    for _ in range(MAKS_PERCOBAAN):
        pelanggan = Pelanggan(
            nomor_member=_nomor_berikutnya(session),
            nama_pelanggan=data.nama_pelanggan,
            no_telepon=telepon,
            tanggal_lahir=data.tanggal_lahir,
            tanggal_daftar=date.today(),
            status_member="aktif",
            saldo_poin=0,
        )
        try:
            tambah_pelanggan(session, pelanggan)   
            session.commit()
            return pelanggan
        except IntegrityError:
            session.rollback()                     
            if cari_by_telepon(session, telepon) is not None:
                raise TeleponSudahTerdaftar()
            

    raise RuntimeError("Gagal membuat nomor member setelah beberapa percobaan")


def ubah_status_member(session: Session, id_pelanggan: int, status_member: str) -> Pelanggan:
    # Kunci baris yang sama dengan finalisasi nota, supaya status tidak berubah
    # di tengah perhitungan poin. Saldo poin tidak diubah: member yang diaktifkan
    # lagi memakai saldo lamanya.
    pelanggan = kunci_pelanggan(session, id_pelanggan)
    if pelanggan is None:
        raise MemberTidakDitemukan()
    if pelanggan.status_member != status_member:
        ubah_status_pelanggan(session, pelanggan, status_member)
    session.commit()
    return pelanggan


def hapus_member(session: Session, id_pelanggan: int) -> None:
    # Kunci baris member agar nota lain tidak bisa memasang member ini di antara
    # pemeriksaan riwayat transaksi dan penghapusan.
    if kunci_pelanggan(session, id_pelanggan) is None:
        raise MemberTidakDitemukan()
    if pelanggan_punya_transaksi(session, id_pelanggan):
        raise MemberPunyaTransaksi()

    try:
        hapus_pelanggan(session, id_pelanggan)
        session.commit()
    except IntegrityError as error:
        session.rollback()
        if error.orig.args[0] == 1451:
            raise MemberPunyaTransaksi() from error
        raise