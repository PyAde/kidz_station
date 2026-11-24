from collections import Counter

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.core.database import get_engine
from app.dao.metode_pembayaran import ambil_metode, daftar_metode
from app.dao.promo import (
    ambil_banyak_promo,
    ambil_promo,
    daftar_promo,
    daftar_promo_dengan_pemakaian,
)
from app.models import Promo, Transaksi, TransaksiPromo

ID_TIDAK_ADA = 9999


def _tanda(benar: bool) -> str:
    return "OK" if benar else "TIDAK SESUAI"


def _nilai(promo: Promo) -> str:
    if promo.jenis_diskon == "persen":
        return f"{promo.nilai_diskon:g}%"
    return f"Rp{promo.nilai_diskon:,.2f}"


def cek_metode(session: Session) -> None:
    print("=== metode_pembayaran ===")
    daftar = daftar_metode(session)
    if not daftar:
        print("Tabel metode_pembayaran belum berisi data.")
        return

    urutan_id = [m.id_metode_pembayaran for m in daftar]
    print(f"1. daftar_metode ({len(daftar)} metode, urut id "
          f"[{_tanda(urutan_id == sorted(urutan_id))}]):")
    for m in daftar:
        print(f"  {m.id_metode_pembayaran:>3}  {m.nama_metode}")

    print("\n2. ambil_metode:")
    for m in daftar:
        hasil = ambil_metode(session, m.id_metode_pembayaran)
        print(f"  id {m.id_metode_pembayaran:>3} -> "
              f"{hasil.nama_metode if hasil else 'None':<20} "
              f"[{_tanda(hasil is m)}]")
    print(f"  id {ID_TIDAK_ADA} -> {ambil_metode(session, ID_TIDAK_ADA)}  (harapan: None)")


def cek_promo(session: Session) -> None:
    print("\n=== promo ===")
    daftar = daftar_promo(session)
    if not daftar:
        print("Tabel promo belum berisi data.")
        return

    kunci = [(p.nama_promo, p.id_promo) for p in daftar]
    print(f"3. daftar_promo ({len(daftar)} promo, urut nama lalu id "
          f"[{_tanda(kunci == sorted(kunci))}]):")
    for p in daftar:
        print(f"  {p.id_promo:>3}  {p.nama_promo[:30]:<30} {p.jenis_diskon:<8} {_nilai(p)}")

    print("\n4. ambil_promo:")
    for p in daftar:
        hasil = ambil_promo(session, p.id_promo)
        print(f"  id {p.id_promo:>3} -> {hasil.nama_promo[:30] if hasil else 'None':<30} "
              f"[{_tanda(hasil is p)}]")
    print(f"  id {ID_TIDAK_ADA} -> {ambil_promo(session, ID_TIDAK_ADA)}  (harapan: None)")

    print("\n5. ambil_banyak_promo:")
    semua_id = sorted(p.id_promo for p in daftar)
    masukan = [semua_id[-1], semua_id[0], semua_id[0], ID_TIDAK_ADA]
    id_hasil = [p.id_promo for p in ambil_banyak_promo(session, masukan)]
    harapan = sorted({semua_id[-1], semua_id[0]})
    print(f"  masukan {masukan} -> {id_hasil}  (harapan {harapan}) "
          f"[{_tanda(id_hasil == harapan)}]")
    hilang = set(masukan) - set(id_hasil)
    if hilang:
        print(f"  id yang tidak ditemukan dibuang diam-diam: {sorted(hilang)}")
        print("  -> service perlu membandingkan jumlah agar promo tak dikenal bisa ditolak.")
    kosong = ambil_banyak_promo(session, [])
    print(f"  masukan [] -> {kosong}  [{_tanda(kosong == [])}]")

    print("\n6. daftar_promo_dengan_pemakaian:")
    pemakaian = daftar_promo_dengan_pemakaian(session)

    hitungan = session.execute(
        select(TransaksiPromo.id_promo, func.count())
        .group_by(TransaksiPromo.id_promo)
    )
    pembanding: dict[int, int] = {id_promo: jumlah for id_promo, jumlah in hitungan}
    per_status = Counter(
        session.execute(
            select(Transaksi.status_transaksi)
            .join(TransaksiPromo, TransaksiPromo.id_transaksi == Transaksi.id_transaksi)
        ).scalars()
    )

    for promo, n in pemakaian:
        benar = n == pembanding.get(promo.id_promo, 0)
        print(f"  {promo.id_promo:>3}  {promo.nama_promo[:30]:<30} dipakai {n:>3} nota "
              f"[{_tanda(benar)}]")

    semua_muncul = {p.id_promo for p, _ in pemakaian} == set(semua_id)
    jumlah_urut = [n for _, n in pemakaian]
    print(f"  Semua promo muncul, termasuk yang belum dipakai: [{_tanda(semua_muncul)}]")
    print(f"  Urut dari pemakaian terbanyak: "
          f"[{_tanda(jumlah_urut == sorted(jumlah_urut, reverse=True))}]")
    print(f"  Total baris transaksi_promo: {sum(jumlah_urut)} "
          f"[{_tanda(sum(jumlah_urut) == sum(pembanding.values()))}]")
    if per_status:
        rincian = ", ".join(f"{s}={n}" for s, n in sorted(per_status.items()))
        print(f"  Rincian status nota yang dihitung: {rincian}")
        print("  -> hitungan ini mencakup semua status nota, bukan hanya 'selesai'.")


def main() -> None:
    engine = get_engine()
    try:
        with Session(engine) as session:
            cek_metode(session)
            cek_promo(session)
    finally:
        engine.dispose()


if __name__ == "__main__":
    main()
