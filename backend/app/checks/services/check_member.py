from datetime import date, timedelta

from sqlalchemy.orm import Session

from app.dao.pelanggan import hitung_pelanggan
from app.models.session import get_engine
from app.schemas.member import MemberBaruIn
from app.services.member import (
    MemberTidakDitemukan, TanggalLahirTidakValid, TeleponSudahTerdaftar,
    TeleponTidakValid, cari_member, daftar_member, daftar_member_baru,
)


def harus_gagal(judul, fungsi, error):
    try:
        fungsi()
        print(f"[GAGAL] {judul}: tidak ditolak")
    except error:
        print(f"[OK]    {judul}: {error.__name__}")


def main() -> None:
    with Session(get_engine()) as session:
        print("cari M-0001       :", cari_member(session, "M-0001").nama_pelanggan)
        print("cari m-0002       :", cari_member(session, "m-0002").nama_pelanggan)
        print("cari 081200000003 :", cari_member(session, "081200000003").nama_pelanggan)
        harus_gagal("cari M-9999", lambda: cari_member(session, "M-9999"), MemberTidakDitemukan)
        harus_gagal("cari teks acak", lambda: cari_member(session, "halo"), MemberTidakDitemukan)

        data, total = daftar_member(session, batas=2, offset=0)
        print("daftar halaman 1  :", [p.nomor_member for p in data], "total", total)

        harus_gagal("telepon sudah dipakai",
                    lambda: daftar_member_baru(session, MemberBaruIn(
                        nama_pelanggan="Uji", no_telepon="081200000001")),
                    TeleponSudahTerdaftar)
        harus_gagal("telepon bukan 08",
                    lambda: daftar_member_baru(session, MemberBaruIn(
                        nama_pelanggan="Uji", no_telepon="0712345678")),
                    TeleponTidakValid)
        harus_gagal("tanggal lahir di masa depan",
                    lambda: daftar_member_baru(session, MemberBaruIn(
                        nama_pelanggan="Uji", no_telepon="081299990000",
                        tanggal_lahir=date.today() + timedelta(days=1))),
                    TanggalLahirTidakValid)

        session.commit = session.flush          # jangan simpan permanen
        baru = daftar_member_baru(session, MemberBaruIn(
            nama_pelanggan="Uji Coba", no_telepon="081299990000"))
        print("member baru       :", baru.nomor_member, baru.no_telepon, baru.status_member)
        session.rollback()

    with Session(get_engine()) as session:
        print("total setelah rollback:", hitung_pelanggan(session), "(harus tetap 5)")


if __name__ == "__main__":
    main()