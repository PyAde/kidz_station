"""Membaca isi detail_transaksi lewat ORM. Hanya SELECT, tidak mengubah data."""

from decimal import Decimal

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.database import get_engine
from app.models import DetailTransaksi, Persediaan, Produk, Transaksi


def main() -> None:
    engine = get_engine()
    try:
        with Session(engine) as session:
            query = (
                select(
                    DetailTransaksi,
                    Transaksi.nomor_nota,
                    Transaksi.status_transaksi,
                    Produk.nama_produk,
                )
                .join(Transaksi, DetailTransaksi.id_transaksi == Transaksi.id_transaksi)
                .join(Persediaan, DetailTransaksi.id_persediaan == Persediaan.id_persediaan)
                .join(Produk, Persediaan.id_produk == Produk.id_produk)
                .order_by(DetailTransaksi.id_transaksi, DetailTransaksi.no_baris)
            )
            hasil = session.execute(query).all()

            if not hasil:
                print("Tabel detail_transaksi belum berisi data.")
                return

            total_per_nota: dict[str, Decimal] = {}
            for detail, nomor_nota, status, nama_produk in hasil:
                subtotal = (detail.harga_satuan - detail.potongan_per_produk) * detail.jumlah
                total_per_nota[nomor_nota] = (
                    total_per_nota.get(nomor_nota, Decimal("0")) + subtotal
                )
                print(
                    f"({detail.id_transaksi}, {detail.no_baris})  {nomor_nota:<20} {status:<11} "
                    f"{nama_produk[:24]:<24} {detail.jumlah:>3} x {detail.harga_satuan:>10} "
                    f"- {detail.potongan_per_produk:>8} = {subtotal:>11}"
                )

            print("\nSubtotal barang per nota (sebelum promo dan poin):")
            for nomor_nota, total in total_per_nota.items():
                print(f"  {nomor_nota:<20} {total:>11}")
            print(f"\nJumlah baris detail: {len(hasil)}")
    finally:
        engine.dispose()


if __name__ == "__main__":
    main()
