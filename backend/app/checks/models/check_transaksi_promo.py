"""Membaca isi transaksi_promo lewat ORM. Hanya SELECT, tidak mengubah data.

Aturan basis, urutan, dan kombinasi promo belum disepakati, jadi skrip ini
tidak menghitung ulang potongan dari definisi promo. Yang diperiksa hanya hal
yang pasti salah: total potongan promo melebihi subtotal barang notanya.
"""

from decimal import Decimal

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.core.database import get_engine
from app.models import DetailTransaksi, Promo, Transaksi, TransaksiPromo


def main() -> None:
    engine = get_engine()
    try:
        with Session(engine) as session:
            query = (
                select(
                    TransaksiPromo,
                    Transaksi.nomor_nota,
                    Transaksi.status_transaksi,
                    Promo.nama_promo,
                    Promo.jenis_diskon,
                    Promo.nilai_diskon,
                )
                .join(Transaksi, TransaksiPromo.id_transaksi == Transaksi.id_transaksi)
                .join(Promo, TransaksiPromo.id_promo == Promo.id_promo)
                .order_by(TransaksiPromo.id_transaksi, TransaksiPromo.id_promo)
            )
            hasil = session.execute(query).all()

            if not hasil:
                print("Tabel transaksi_promo belum berisi data.")
                return

            # Subtotal barang per transaksi dihitung terpisah agar tidak
            # tergandakan oleh join dengan beberapa promo.
            subtotal_query = select(
                DetailTransaksi.id_transaksi,
                func.sum(
                    (DetailTransaksi.harga_satuan - DetailTransaksi.potongan_per_produk)
                    * DetailTransaksi.jumlah
                ),
            ).group_by(DetailTransaksi.id_transaksi)
            subtotal_barang: dict[int, Decimal] = {
                id_transaksi: subtotal
                for id_transaksi, subtotal in session.execute(subtotal_query).all()
            }

            potongan_per_nota: dict[int, Decimal] = {}
            nota: dict[int, tuple[str, str]] = {}
            for tp, nomor_nota, status, nama_promo, jenis, nilai in hasil:
                potongan_per_nota[tp.id_transaksi] = (
                    potongan_per_nota.get(tp.id_transaksi, Decimal("0"))
                    + tp.nominal_potongan
                )
                nota[tp.id_transaksi] = (nomor_nota, status)
                definisi = f"{nilai}%" if jenis == "persen" else f"Rp{nilai}"
                print(
                    f"({tp.id_transaksi}, {tp.id_promo})  {nomor_nota:<20} {status:<11} "
                    f"{nama_promo[:24]:<24} {jenis:<8} {definisi:>12} "
                    f"potongan = {tp.nominal_potongan:>11}"
                )

            print("\nRingkasan per nota (subtotal barang sesudah potongan per produk):")
            jumlah_peringatan = 0
            for id_transaksi, total_potongan in potongan_per_nota.items():
                nomor_nota, status = nota[id_transaksi]
                subtotal = subtotal_barang.get(id_transaksi, Decimal("0"))
                print(
                    f"  {nomor_nota:<20} {status:<11} subtotal {subtotal:>11}  "
                    f"promo {total_potongan:>11}  sisa {subtotal - total_potongan:>11}"
                )
                if id_transaksi not in subtotal_barang:
                    print("    PERINGATAN: nota punya promo tetapi belum punya baris detail.")
                    jumlah_peringatan += 1
                elif total_potongan > subtotal:
                    print("    PERINGATAN: total potongan promo melebihi subtotal barang.")
                    jumlah_peringatan += 1

            print(f"\nJumlah baris transaksi_promo: {len(hasil)}")
            if jumlah_peringatan:
                print(f"Peringatan: {jumlah_peringatan}")
            else:
                print("Tidak ada peringatan yang diperiksa skrip ini.")
    finally:
        engine.dispose()


if __name__ == "__main__":
    main()
