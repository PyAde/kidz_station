"""Bandingkan kelima laporan Python dan SQL. Pemeriksaan hanya menjalankan SELECT."""

from datetime import date
from pathlib import Path
import re

from sqlalchemy import select, text
from sqlalchemy.orm import Session

from app.core.database import get_engine
from app.models import Lokasi, Transaksi
from app.schemas.laporan import KategoriOut, PegawaiOut, PenjualanOut, ProdukTerlarisOut
from app.schemas.persediaan import PersediaanOut
from app.services import laporan


def baca_query():
    path = Path(__file__).resolve().parents[4] / "database/query_laporan_owner.sql"
    bagian = re.split(r"^-- laporan: ([\w-]+)\n", path.read_text(), flags=re.MULTILINE)
    return {
        nama: text(re.sub(r"@(\w+)", r":\1", sql))
        for nama, sql in zip(bagian[1::2], bagian[2::2], strict=True)
    }


def main() -> int:
    query = baca_query()
    gagal = False
    with Session(get_engine()) as session:
        lokasi = session.scalar(select(Lokasi.id_lokasi).order_by(Lokasi.id_lokasi).limit(1))
        bayar = session.scalar(
            select(Transaksi.tanggal_pembayaran)
            .where(Transaksi.status_transaksi == "selesai", Transaksi.deleted_at.is_(None))
            .order_by(Transaksi.tanggal_pembayaran)
            .limit(1)
        )
        bervariasi = [
            (laporan.FilterTransaksi(None, None, None), 5, "hari"),
            (laporan.FilterTransaksi(None, None, lokasi), 50, "bulan"),
            (laporan.FilterTransaksi(bayar.date(), bayar.date(), None), 1, "hari")
            if bayar is not None else (laporan.FilterTransaksi(None, date.max, lokasi), 1, "hari"),
            (laporan.FilterTransaksi(None, None, -1), 5, "hari"),
        ]
        for nama, schema, buat in (
            ("produk-terlaris", ProdukTerlarisOut, lambda f, b, p: laporan.produk_terlaris(session, f, b)),
            ("penjualan", PenjualanOut, lambda f, b, p: laporan.penjualan(session, f, p)),
            ("kategori", KategoriOut, lambda f, b, p: laporan.kategori(session, f)),
            ("stok-menipis", PersediaanOut, lambda f, b, p: laporan.stok_menipis(session, f.id_lokasi)),
            ("pegawai", PegawaiOut, lambda f, b, p: laporan.pegawai(session, f)),
        ):
            cocok = True
            jumlah = []
            for filter_, batas, per in bervariasi:
                parameter = vars(filter_) | {"batas": batas, "per": per}
                aktual = buat(filter_, batas, per)
                acuan = [
                    schema.model_validate(row, by_name=True)
                    for row in session.execute(query[nama], parameter).mappings()
                ]
                cocok &= aktual == acuan
                jumlah.append(f"{len(aktual)}/{len(acuan)}")
            gagal |= not cocok
            print(f"{'OK' if cocok else 'GAGAL'} {nama}: Python/SQL per skenario = {', '.join(jumlah)}")
    return int(gagal)


if __name__ == "__main__":
    raise SystemExit(main())
