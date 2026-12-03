from decimal import Decimal, ROUND_HALF_UP
from unittest.mock import patch

from pymysql.err import IntegrityError as MySQLIntegrityError
from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.database import get_engine
from app.dao import kasir as dao
from app.models import (
    DetailTransaksi, Lokasi, MetodePembayaran, Pelanggan, PenggunaInternal,
    Persediaan, Promo, Transaksi, TransaksiPromo,
)
from app.schemas.kasir import BarisBaruIn, BarisUbahIn, SelesaikanNotaIn
from app.services import kasir


def catat(kasus, cocok):
    print(f"{'OK' if cocok else 'GAGAL'} {kasus}")
    if not cocok:
        raise AssertionError(kasus)


def ditolak(kasus, jenis, tindakan, *, field=None, pesan=None):
    try:
        tindakan()
    except jenis as error:
        cocok = (field is None or error.field == field) and (pesan is None or pesan in str(error))
        catat(kasus, cocok)
    else:
        catat(kasus, False)


def keadaan(session):
    jumlah = tuple(
        session.scalar(select(func.count()).select_from(model))
        for model in (Transaksi, DetailTransaksi, TransaksiPromo)
    )
    stok = session.execute(select(
        Persediaan.id_persediaan, Persediaan.stok_total, Persediaan.stok_disisihkan,
        Persediaan.diperbarui_oleh, Persediaan.diperbarui_pada,
    ).order_by(Persediaan.id_persediaan)).all()
    saldo = session.execute(select(
        Pelanggan.id_pelanggan, Pelanggan.saldo_poin, Pelanggan.status_member,
    ).order_by(Pelanggan.id_pelanggan)).all()
    return jumlah, stok, saldo


def cari_persiapan(session):
    karyawan = session.scalars(select(PenggunaInternal).join(PenggunaInternal.lokasi).where(
        PenggunaInternal.peran_akses == "karyawan", PenggunaInternal.status_jabatan.is_(True),
        Lokasi.aktif.is_(True), Lokasi.jenis_lokasi == "Toko",
    ).order_by(PenggunaInternal.id_pengguna)).all()
    for pengguna in karyawan:
        barang = dao.daftar_barang(session, pengguna.id_lokasi, None)
        utama = next((p for p in barang if p.stok_tersedia >= 2 and p.produk.harga_jual > 1), None)
        kedua = next((p for p in barang if p is not utama and p.produk.harga_jual > 0), None)
        if utama is not None and kedua is not None:
            return pengguna, utama, kedua
    raise AssertionError("Data contoh memerlukan toko aktif dengan pegawai dan dua persediaan Dijual")


def input_baris(stok, jumlah=1, potongan=Decimal("0.00"), usia=None):
    return BarisBaruIn(
        id_persediaan=stok.id_persediaan, jumlah=jumlah, potongan_per_produk=potongan,
        usia_pengguna=stok.produk.rentang_usia.usia_awal if usia is None else usia,
    )


def rupiah(angka):
    return angka.quantize(Decimal("1"), rounding=ROUND_HALF_UP)


def uji_usia_otomatis(session, pegawai, stok):
    rentang = stok.produk.rentang_usia
    id_nota = kasir.buat_nota(session, pegawai, None).id_transaksi
    otomatis = kasir.tambah_baris(session, pegawai, id_nota, BarisBaruIn(id_persediaan=stok.id_persediaan, jumlah=1))
    no_baris = otomatis.baris[0].no_baris
    catat("Tambah baris tanpa usia diisi usia_awal produk",
          len(otomatis.baris) == 1 and otomatis.baris[0].usia_pengguna == rentang.usia_awal
          and session.get(DetailTransaksi, (id_nota, no_baris)).usia_pengguna == rentang.usia_awal)
    gabung = kasir.tambah_baris(session, pegawai, id_nota, input_baris(stok))
    catat("Baris usia otomatis bergabung dengan usia yang sama",
          len(gabung.baris) == 1 and gabung.baris[0].jumlah == 2)
    usia_salah = rentang.usia_akhir + 1 if rentang.usia_akhir is not None else rentang.usia_awal - 1
    if usia_salah >= 0:
        ditolak("PATCH usia di luar rentang", kasir.InputKasirTidakValid,
                lambda: kasir.ubah_baris(session, pegawai, id_nota, no_baris, BarisUbahIn(usia_pengguna=usia_salah)),
                field="usia_pengguna", pesan="rentang")
    if rentang.usia_akhir is None or rentang.usia_akhir > rentang.usia_awal:
        kasir.ubah_baris(session, pegawai, id_nota, no_baris, BarisUbahIn(usia_pengguna=rentang.usia_awal + 1))
    ulang = kasir.ubah_baris(session, pegawai, id_nota, no_baris, BarisUbahIn(usia_pengguna=None))
    catat("PATCH usia null diisi ulang usia_awal", ulang.baris[0].usia_pengguna == rentang.usia_awal)
    kasir.batalkan_nota(session, pegawai, id_nota)


def uji(session: Session):
    pegawai, a, b = cari_persiapan(session)
    stok_lain = session.scalar(select(Persediaan).where(Persediaan.id_lokasi != pegawai.id_lokasi).limit(1))
    member = session.scalar(select(Pelanggan).where(
        Pelanggan.status_member == "aktif", Pelanggan.saldo_poin > 0,
    ).order_by(Pelanggan.id_pelanggan).limit(1))
    persen = session.scalar(select(Promo).where(Promo.jenis_diskon == "persen").order_by(Promo.id_promo))
    nominal = session.scalar(select(Promo).where(Promo.jenis_diskon == "nominal").order_by(Promo.id_promo))
    tunai = session.scalar(select(MetodePembayaran).where(MetodePembayaran.nama_metode == "Tunai"))
    nontunai = session.scalar(select(MetodePembayaran).where(MetodePembayaran.nama_metode != "Tunai"))
    if any(item is None for item in (stok_lain, member, persen, nominal, tunai, nontunai)):
        raise AssertionError("Data contoh memerlukan stok lintas lokasi, member berpoin, dua jenis promo dan metode bayar")

    nomor_dicoba = []
    tambah_asli = dao.tambah_nota

    def bentrok_sekali(db, nota):
        nomor_dicoba.append(nota.nomor_nota)
        if len(nomor_dicoba) == 1:
            raise IntegrityError(None, None, MySQLIntegrityError(1062, "Nomor nota duplikat untuk uji"))
        tambah_asli(db, nota)

    with patch.object(dao, "tambah_nota", side_effect=bentrok_sekali), patch.object(
        session, "rollback", wraps=session.rollback,
    ) as rollback:
        nota = kasir.buat_nota(session, pegawai, member.id_pelanggan)
        catat("Bentrok nomor nota memicu rollback penuh dan percobaan nomor berikutnya",
              rollback.call_count == 1 and len(nomor_dicoba) == 2
              and int(nomor_dicoba[1][-4:]) == int(nomor_dicoba[0][-4:]) + 1)
    id_nota = nota.id_transaksi
    catat("Draft baru dan audit pembuat",
          nota.status_transaksi == "draft" and nota.pelanggan.id_pelanggan == member.id_pelanggan
          and session.get(Transaksi, id_nota).created_by == pegawai.id_pengguna
          and session.get(Transaksi, id_nota).updated_by is None)

    def bayar(**nilai):
        return SelesaikanNotaIn.model_validate(
            {"id_metode_pembayaran": tunai.id_metode_pembayaran, "uang_diterima": "9999999999.99"} | nilai
        )

    def selesai(data):
        return kasir.selesaikan_nota(session, pegawai, id_nota, data)

    def tambah(data):
        return kasir.tambah_baris(session, pegawai, id_nota, data)

    ditolak("Nota kosong", kasir.KonflikKasir, lambda: selesai(bayar()), pesan="Nota belum berisi barang")
    usia = a.produk.rentang_usia
    usia_salah = usia.usia_akhir + 1 if usia.usia_akhir is not None else usia.usia_awal - 1
    if usia_salah < 0:
        usia = b.produk.rentang_usia
        usia_salah = usia.usia_akhir + 1 if usia.usia_akhir is not None else usia.usia_awal - 1
        target = b
    else:
        target = a
    ditolak("Usia di luar rentang", kasir.InputKasirTidakValid,
            lambda: tambah(input_baris(target, usia=usia_salah)), field="usia_pengguna", pesan="rentang")
    uji_usia_otomatis(session, pegawai, a)
    ditolak("Persediaan beda lokasi", kasir.InputKasirTidakValid,
            lambda: tambah(input_baris(stok_lain)), field="id_persediaan")
    ditolak("Potongan per unit melebihi harga", kasir.InputKasirTidakValid,
            lambda: tambah(input_baris(a, potongan=a.produk.harga_jual + 1)), field="potongan_per_produk")
    ditolak("Jumlah melebihi stok", kasir.KonflikKasir,
            lambda: tambah(input_baris(a, a.stok_tersedia + 1)), pesan=a.produk.sku)

    satuan_potongan = Decimal("1.50")
    draft = tambah(input_baris(a, potongan=satuan_potongan))
    no_a = draft.baris[0].no_baris
    draft = tambah(input_baris(a, potongan=satuan_potongan))
    catat("Tambahan identik bergabung", len(draft.baris) == 1 and draft.baris[0].jumlah == 2)
    ditolak("Jumlah gabungan per rak melampaui stok", kasir.KonflikKasir,
            lambda: tambah(input_baris(a, a.stok_tersedia - 1)), pesan=a.produk.sku)
    draft = tambah(input_baris(b))
    no_b = draft.baris[-1].no_baris
    stok_awal_a, stok_awal_b = a.stok_total, b.stok_total
    catat("Dua persediaan pada draft dan snapshot biaya",
          no_a != no_b and len(draft.baris) == 2
          and session.get(DetailTransaksi, (id_nota, no_a)).biaya_per_produk == a.biaya_rata_rata)

    kedua_promo = sorted([persen, nominal], key=lambda item: item.id_promo)
    for item in kedua_promo:
        draft = kasir.pasang_promo(session, pegawai, id_nota, item.id_promo)
    draft = kasir.pasang_promo(session, pegawai, id_nota, persen.id_promo)
    catat("PUT promo idempoten", len(draft.promo) == 2)
    draft = kasir.lepas_promo(session, pegawai, id_nota, nominal.id_promo)
    catat("Lepas promo menghitung ulang ringkasan",
          len(draft.promo) == 1 and draft.ringkasan.potongan_promo == draft.promo[0].nominal_potongan)
    kasir.pasang_promo(session, pegawai, id_nota, nominal.id_promo)
    habis_barang = kasir.hapus_baris(session, pegawai, id_nota, no_b)
    catat("Hapus baris pada draft", len(habis_barang.baris) == 1)
    draft = tambah(input_baris(b))
    no_b = draft.baris[-1].no_baris
    for no_baris, barang in [(no_a, a), (no_b, b)]:
        hampir_penuh = BarisUbahIn(potongan_per_produk=barang.produk.harga_jual)
        nol = kasir.ubah_baris(session, pegawai, id_nota, no_baris, hampir_penuh)
    catat("Promo dibatasi dasar promo saat dasar nol",
          nol.ringkasan.sisa_tagihan == 0 and all(p.nominal_potongan == 0 for p in nol.promo))
    kasir.ubah_baris(session, pegawai, id_nota, no_b, BarisUbahIn(potongan_per_produk=Decimal("0.00")))
    draft = kasir.ubah_baris(session, pegawai, id_nota, no_a, BarisUbahIn(potongan_per_produk=satuan_potongan))
    ditolak("PATCH jumlah melebihi stok", kasir.KonflikKasir,
            lambda: kasir.ubah_baris(session, pegawai, id_nota, no_a, BarisUbahIn(jumlah=a.stok_tersedia + 1)))

    subtotal = rupiah(2 * a.produk.harga_jual + b.produk.harga_jual)
    potongan_barang = rupiah(2 * satuan_potongan)
    dasar = subtotal - potongan_barang
    harapan_promo = rupiah(min(dasar, dasar * persen.nilai_diskon / 100 + nominal.nilai_diskon))
    sisa = dasar - harapan_promo
    saldo_awal = member.saldo_poin
    maksimal = min(saldo_awal, int(sisa // 100))
    ringkasan = draft.ringkasan
    print(f"Ringkasan draft: subtotal={ringkasan.subtotal}, potongan barang={ringkasan.potongan_barang}, "
          f"promo={ringkasan.potongan_promo}, sisa={ringkasan.sisa_tagihan}, poin maksimal={ringkasan.poin_maksimal}")
    print(f"Hitung manual: subtotal={subtotal}, potongan barang={potongan_barang}, "
          f"promo={harapan_promo}, sisa={sisa}, poin maksimal={maksimal}")
    catat("Ringkasan draft cocok dengan hitung manual", (
        ringkasan.subtotal, ringkasan.potongan_barang, ringkasan.potongan_promo,
        ringkasan.sisa_tagihan, ringkasan.poin_maksimal,
    ) == (subtotal, potongan_barang, harapan_promo, sisa, maksimal))
    catat("Stok belum berubah selama draft", (a.stok_total, b.stok_total) == (stok_awal_a, stok_awal_b))

    keadaan_draft = keadaan(session)
    for kasus, nilai, field in (
        ("Poin melebihi batas", {"gunakan_poin": True, "poin_digunakan": maksimal + 1}, "poin_digunakan"),
        ("Poin dikirim walau pilihan false", {"poin_digunakan": 1}, "poin_digunakan"),
        ("Tunai tidak dikirim", {"uang_diterima": None}, "uang_diterima"),
        ("Tunai kurang", {"uang_diterima": "0.00"}, "uang_diterima"),
        ("Nontunai tanpa referensi", {"id_metode_pembayaran": nontunai.id_metode_pembayaran}, "referensi_pembayaran"),
        ("Metode tidak ditemukan", {"id_metode_pembayaran": 2_147_483_647}, "id_metode_pembayaran"),
    ):
        ditolak(kasus, kasir.InputKasirTidakValid, lambda: selesai(bayar(**nilai)), field=field)
        catat(f"Rollback setelah {kasus}", keadaan(session) == keadaan_draft
              and kasir.ambil_nota(session, pegawai, id_nota) == draft)

    awal, akhir = sorted([a, b], key=lambda stok: stok.id_persediaan)
    stok_akhir_sebelum = akhir.stok_total
    akhir.stok_total = akhir.stok_disisihkan
    session.flush()
    saat_stok_kurang = keadaan(session)
    lihat_stok_pertama = []
    kunci_asli = kasir.persediaan.kunci_persediaan

    def amati_rak(db, id_persediaan):
        if id_persediaan == akhir.id_persediaan:
            lihat_stok_pertama.append(db.scalar(
                select(Persediaan.stok_total).where(Persediaan.id_persediaan == awal.id_persediaan)
            ))
        return kunci_asli(db, id_persediaan)

    with patch.object(kasir.persediaan, "kunci_persediaan", side_effect=amati_rak):
        ditolak("Stok rak kedua gagal saat finalisasi", kasir.KonflikKasir,
                lambda: selesai(bayar()), pesan=akhir.produk.sku)
    stok_pertama_awal, jumlah_pertama = (stok_awal_a, 2) if awal is a else (stok_awal_b, 1)
    catat("Perubahan rak pertama sudah dikirim sebelum rak kedua gagal",
          lihat_stok_pertama == [stok_pertama_awal - jumlah_pertama])
    catat("Rollback stok di tengah finalisasi mengembalikan seluruh operasi",
          keadaan(session) == saat_stok_kurang and kasir.ambil_nota(session, pegawai, id_nota) == draft)
    akhir.stok_total = stok_akhir_sebelum
    session.flush()

    dipakai = max(1, maksimal // 2)
    bayar_bersih = sisa - dipakai * 100
    diperoleh = int(bayar_bersih // 10_000)
    nota_selesai = selesai(bayar(gunakan_poin=True, poin_digunakan=dipakai))
    session.expire_all()
    transaksi = session.get(Transaksi, id_nota)
    print(f"Finalisasi: total bayar={nota_selesai.ringkasan.total_bayar}, "
          f"poin dipakai={transaksi.poin_digunakan}, poin diperoleh={transaksi.poin_diperoleh}")
    print(f"Stok total {a.produk.sku}: {stok_awal_a} -> {a.stok_total}; "
          f"{b.produk.sku}: {stok_awal_b} -> {b.stok_total}")
    print(f"Saldo poin member: {saldo_awal} -> {member.saldo_poin}")
    catat("Finalisasi member, pembayaran dan snapshot poin",
          nota_selesai.status_transaksi == "selesai" and nota_selesai.pembayaran.jumlah_pembayaran == bayar_bersih
          and transaksi.tanggal_pembayaran == transaksi.dikonfirmasi_pada and transaksi.updated_at is not None
          and transaksi.saldo_poin_sebelum == saldo_awal and transaksi.poin_digunakan == dipakai
          and transaksi.poin_diperoleh == diperoleh
          and transaksi.saldo_poin_sesudah == member.saldo_poin == saldo_awal - dipakai + diperoleh
          and transaksi.status_penggunaan_poin == "gunakan")
    catat("Stok dan audit berubah sekali",
          a.stok_total == stok_awal_a - 2 and b.stok_total == stok_awal_b - 1
          and a.diperbarui_oleh == b.diperbarui_oleh == pegawai.id_pengguna
          and transaksi.updated_by == pegawai.id_pengguna)
    sudah_selesai = keadaan(session)
    ditolak("Selesaikan dua kali", kasir.KonflikKasir, lambda: selesai(bayar()), pesan="Nota sudah selesai")
    ditolak("Ubah nota selesai", kasir.KonflikKasir,
            lambda: kasir.ubah_member(session, pegawai, id_nota, None), pesan="tidak berstatus draft")
    ditolak("Batalkan nota selesai", kasir.KonflikKasir,
            lambda: kasir.batalkan_nota(session, pegawai, id_nota))
    catat("Nota selesai dan stok tidak berubah setelah operasi ditolak",
          keadaan(session) == sudah_selesai and kasir.ambil_nota(session, pegawai, id_nota) == nota_selesai)

    for jenis in ("nonmember", "nonaktif", "aktif saldo nol"):
        barang = dao.daftar_barang(session, pegawai.id_lokasi, None)[0]
        if jenis == "nonaktif":
            member.status_member = "nonaktif"
        if jenis == "aktif saldo nol":
            member.status_member = "aktif"
            member.saldo_poin = 0
        session.flush()
        terpilih = None if jenis == "nonmember" else member.id_pelanggan
        baru = kasir.buat_nota(session, pegawai, terpilih)
        kasir.tambah_baris(session, pegawai, baru.id_transaksi, input_baris(barang))
        kasir.selesaikan_nota(session, pegawai, baru.id_transaksi, bayar())
        nota_poin = session.get(Transaksi, baru.id_transaksi)
        if jenis == "aktif saldo nol":
            sesuai = (nota_poin.saldo_poin_sebelum == 0
                      and nota_poin.poin_diperoleh == int(nota_poin.jumlah_pembayaran // 10_000)
                      and member.saldo_poin == nota_poin.saldo_poin_sesudah == nota_poin.poin_diperoleh)
        else:
            sesuai = nota_poin.poin_diperoleh == 0 and nota_poin.saldo_poin_sebelum is None and nota_poin.saldo_poin_sesudah is None
        catat(f"Aturan poin {jenis}", sesuai and nota_poin.status_penggunaan_poin == "tidak_berlaku"
              and not nota_poin.poin_ditawarkan and nota_poin.poin_digunakan == nota_poin.potongan_poin == 0)

    awal_batal = keadaan(session)[1:]
    nota_batal = kasir.buat_nota(session, pegawai, None)
    batal = kasir.batalkan_nota(session, pegawai, nota_batal.id_transaksi)
    catat("Batalkan draft tanpa memengaruhi stok dan poin",
          batal.status_transaksi == "dibatalkan" and keadaan(session)[1:] == awal_batal)


def main() -> int:
    engine = get_engine()
    sukses = True
    with Session(engine) as session:
        awal = keadaan(session)
        session.commit = session.flush
        try:
            uji(session)
        except AssertionError as error:
            print(f"Pengujian berhenti: {error}")
            sukses = False
        finally:
            session.rollback()
    with Session(engine) as session:
        akhir = keadaan(session)
    print(f"Rollback jumlah transaksi/detail/promo: {awal[0]} -> {akhir[0]}")
    print(f"Rollback stok: {len(awal[1])} baris, {'sama' if awal[1] == akhir[1] else 'berbeda'}")
    print(f"Rollback saldo dan status member: {len(awal[2])} baris, {'sama' if awal[2] == akhir[2] else 'berbeda'}")
    return int(not sukses or awal != akhir)


if __name__ == "__main__":
    try:
        raise SystemExit(main())
    except Exception as error:
        raise SystemExit(f"Skrip gagal ({type(error).__name__}).") from None
