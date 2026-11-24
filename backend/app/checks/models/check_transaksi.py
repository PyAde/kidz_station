from collections import Counter

from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from app.core.database import get_engine
from app.models import Transaksi


def cari_peringatan(t: Transaksi) -> list[str]:
    peringatan: list[str] = []

    if t.lokasi.jenis_lokasi != "Toko":
        peringatan.append(f"lokasi {t.lokasi.kode_lokasi} bertipe {t.lokasi.jenis_lokasi}, bukan Toko")
    elif not t.lokasi.aktif:
        peringatan.append(f"toko {t.lokasi.kode_lokasi} tidak aktif")

    if t.id_pelanggan is None and (
        t.poin_digunakan
        or t.poin_diperoleh
        or t.potongan_poin
        or t.saldo_poin_sebelum is not None
        or t.saldo_poin_sesudah is not None
    ):
        peringatan.append("nonmember tetapi memiliki angka poin/saldo")

    return peringatan


def main() -> None:
    engine = get_engine()
    try:
        with Session(engine) as session:
            statement = (
                select(Transaksi)
                .options(
                    selectinload(Transaksi.lokasi),
                    selectinload(Transaksi.pelanggan),
                    selectinload(Transaksi.metode_pembayaran),
                    selectinload(Transaksi.pembuat),
                    selectinload(Transaksi.pengubah),
                    selectinload(Transaksi.penghapus),
                )
                .order_by(Transaksi.id_transaksi)
            )
            daftar = session.scalars(statement).all()

            if not daftar:
                print("Tabel transaksi belum berisi data.")
                return

            jumlah_peringatan = 0
            for t in daftar:
                member = (
                    f"{t.pelanggan.nomor_member} ({t.pelanggan.nama_pelanggan})"
                    if t.pelanggan is not None
                    else "nonmember"
                )
                metode = t.metode_pembayaran.nama_metode if t.metode_pembayaran else "-"
                bayar = f"Rp{t.jumlah_pembayaran:,.2f}" if t.jumlah_pembayaran is not None else "-"

                print(
                    f"ID {t.id_transaksi}: {t.nomor_nota}  [{t.status_transaksi}]  "
                    f"{t.tanggal_transaksi:%Y-%m-%d %H:%M}"
                )
                print(f"    lokasi   : {t.lokasi.kode_lokasi} - {t.lokasi.nama_lokasi}")
                print(f"    pembeli  : {member}")
                print(
                    f"    poin     : status={t.status_penggunaan_poin}, "
                    f"ditawarkan={'ya' if t.poin_ditawarkan else 'tidak'}, "
                    f"digunakan={t.poin_digunakan}, diperoleh={t.poin_diperoleh}, "
                    f"saldo {t.saldo_poin_sebelum} -> {t.saldo_poin_sesudah}"
                )
                print(f"    bayar    : {metode}, {bayar}")
                print(f"    dibuat   : {t.pembuat.nama_login} pada {t.created_at:%Y-%m-%d %H:%M}")
                if t.pengubah is not None and t.updated_at is not None:
                    print(f"    diubah   : {t.pengubah.nama_login} pada {t.updated_at:%Y-%m-%d %H:%M}")
                if t.penghapus is not None and t.deleted_at is not None:
                    print(f"    DIHAPUS  : {t.penghapus.nama_login} pada {t.deleted_at:%Y-%m-%d %H:%M}")

                for pesan in cari_peringatan(t):
                    print(f"    PERINGATAN: {pesan}")
                    jumlah_peringatan += 1

            print()
            per_status = Counter(t.status_transaksi for t in daftar)
            ringkasan = ", ".join(f"{s}={n}" for s, n in sorted(per_status.items()))
            print(f"Jumlah transaksi: {len(daftar)} ({ringkasan})")
            if jumlah_peringatan:
                print(f"Peringatan aturan bisnis: {jumlah_peringatan}")
            else:
                print("Tidak ada peringatan aturan bisnis yang diperiksa skrip ini.")
    finally:
        engine.dispose()


if __name__ == "__main__":
    main()
