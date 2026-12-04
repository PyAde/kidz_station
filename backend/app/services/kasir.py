from collections import Counter
from collections.abc import Iterator
from contextlib import contextmanager
from dataclasses import dataclass
from decimal import Decimal, ROUND_HALF_UP

from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.dao import kasir as dao, lokasi, metode_pembayaran, pelanggan, persediaan, promo, transaksi
from app.dao.produk import STATUS_DIJUAL
from app.models import (
    DetailTransaksi, Lokasi, Pelanggan, PenggunaInternal, Persediaan, Produk,
    Transaksi, TransaksiPromo,
)
from app.schemas.kasir import (
    BarangKasirOut, BarisBaruIn, BarisNotaOut, BarisUbahIn, DaftarNotaOut, MetodePembayaranOut,
    NotaOut, NotaRingkasOut, PembayaranNotaOut, PromoNotaOut, PromoOut, RingkasanNotaOut,
    SelesaikanNotaIn,
)
from app.schemas.member import MemberOut

NOL = Decimal("0.00")
NILAI_POIN = 100
RUPIAH_PER_POIN_BARU = 10_000
BATAS_UANG_DB = Decimal("9999999999.99")
BATAS_SALDO_DB = 2_147_483_647


class AksesKasirDitolak(Exception):
    pass


class DataKasirTidakDitemukan(Exception):
    pass


class KonflikKasir(Exception):
    pass


class InputKasirTidakValid(Exception):
    def __init__(self, field: str, pesan: str):
        super().__init__(pesan)
        self.field = field


@dataclass
class RincianNota:
    nota: Transaksi
    baris: list[DetailTransaksi]
    promo: list[TransaksiPromo]


def wajib_karyawan(pengguna: PenggunaInternal) -> None:
    if pengguna.peran_akses == "owner":
        raise AksesKasirDitolak("Owner hanya dapat melihat nota")
    if pengguna.peran_akses != "karyawan":
        raise AksesKasirDitolak("Akses ditolak untuk peran ini")


def _toko_karyawan(session: Session, pengguna: PenggunaInternal) -> Lokasi:
    wajib_karyawan(pengguna)
    toko = dao.toko_aktif(session, pengguna.id_lokasi) if pengguna.id_lokasi is not None else None
    if toko is None:
        raise AksesKasirDitolak("Kasir hanya dapat digunakan pada toko aktif")
    return toko


def daftar_barang(
    session: Session, pengguna: PenggunaInternal, id_lokasi: int | None, cari: str | None
) -> list[BarangKasirOut]:
    if pengguna.peran_akses == "karyawan":
        id_lokasi = pengguna.id_lokasi
    if id_lokasi is None:
        raise InputKasirTidakValid("id_lokasi", "Lokasi wajib diisi untuk owner")
    if lokasi.ambil_toko_aktif(session, id_lokasi) is None:
        raise InputKasirTidakValid("id_lokasi", "Lokasi harus berupa toko aktif")
    data = dao.daftar_barang(session, id_lokasi, cari.strip() if cari else None)
    return [BarangKasirOut.model_validate(item) for item in data]


def daftar_promo(session: Session) -> list[PromoOut]:
    return [PromoOut.model_validate(item) for item in promo.daftar_promo(session)]


def daftar_metode(session: Session) -> list[MetodePembayaranOut]:
    return [MetodePembayaranOut.model_validate(item) for item in metode_pembayaran.daftar_metode(session)]


def _rupiah(nilai: Decimal) -> Decimal:
    return nilai.quantize(Decimal("1"), rounding=ROUND_HALF_UP).quantize(Decimal("0.01"))


def _nilai_barang(baris: list[DetailTransaksi]) -> tuple[Decimal, Decimal]:
    subtotal = _rupiah(sum((item.jumlah * item.harga_satuan for item in baris), NOL))
    potongan = _rupiah(sum((item.jumlah * item.potongan_per_produk for item in baris), NOL))
    return subtotal, potongan


def _hitung_ulang_promo(rincian: RincianNota) -> None:
    subtotal, potongan_barang = _nilai_barang(rincian.baris)
    dasar = subtotal - potongan_barang
    kumulatif = NOL
    for item in sorted(rincian.promo, key=lambda item: item.id_promo):
        promo_master = item.promo
        nominal = promo_master.nilai_diskon
        if promo_master.jenis_diskon == "persen":
            nominal = dasar * nominal / 100
        berikutnya = min(dasar, kumulatif + nominal)
        potongan = _rupiah(berikutnya) - _rupiah(kumulatif)
        if potongan > BATAS_UANG_DB:
            raise InputKasirTidakValid("id_promo", "Potongan promo melampaui batas penyimpanan")
        item.nominal_potongan = potongan
        kumulatif = berikutnya


def _member_aktif(member: Pelanggan | None) -> bool:
    return member is not None and member.status_member == "aktif"


def _poin_maksimal(saldo: int, sisa_tagihan: Decimal) -> int:
    return min(saldo, max(0, int(sisa_tagihan // NILAI_POIN)))


def _ringkasan(rincian: RincianNota) -> RingkasanNotaOut:
    nota = rincian.nota
    subtotal, potongan_barang = _nilai_barang(rincian.baris)
    potongan_promo = sum((item.nominal_potongan for item in rincian.promo), NOL)
    sisa = subtotal - potongan_barang - potongan_promo
    if nota.status_transaksi == "selesai":
        saldo = nota.saldo_poin_sebelum or 0
        potongan_poin = nota.potongan_poin
        total = nota.jumlah_pembayaran
        poin_diperoleh = nota.poin_diperoleh
    else:
        aktif = _member_aktif(nota.pelanggan)
        saldo = nota.pelanggan.saldo_poin if aktif else 0
        potongan_poin = NOL
        total = sisa
        poin_diperoleh = int(total // RUPIAH_PER_POIN_BARU) if aktif else 0
    return RingkasanNotaOut(
        subtotal=subtotal, potongan_barang=potongan_barang, potongan_promo=potongan_promo,
        sisa_tagihan=sisa, poin_maksimal=_poin_maksimal(saldo, sisa),
        potongan_poin=potongan_poin, total_bayar=total, perkiraan_poin_diperoleh=poin_diperoleh,
    )


def _keluaran(rincian: RincianNota) -> NotaOut:
    nota = rincian.nota
    pembayaran = None
    if nota.status_transaksi == "selesai":
        pembayaran = PembayaranNotaOut(
            id_metode_pembayaran=nota.id_metode_pembayaran,
            nama_metode=nota.metode_pembayaran.nama_metode,
            tanggal_pembayaran=nota.tanggal_pembayaran,
            jumlah_pembayaran=nota.jumlah_pembayaran,
            referensi_pembayaran=nota.referensi_pembayaran,
        )
    return NotaOut(
        id_transaksi=nota.id_transaksi, nomor_nota=nota.nomor_nota,
        status_transaksi=nota.status_transaksi, tanggal_transaksi=nota.tanggal_transaksi,
        id_lokasi=nota.id_lokasi,
        pelanggan=MemberOut.model_validate(nota.pelanggan) if nota.pelanggan else None,
        baris=[
            BarisNotaOut(
                no_baris=item.no_baris, id_persediaan=item.id_persediaan,
                sku=item.persediaan.produk.sku, nama_produk=item.persediaan.produk.nama_produk,
                jumlah=item.jumlah, harga_satuan=item.harga_satuan,
                potongan_per_produk=item.potongan_per_produk, usia_pengguna=item.usia_pengguna,
                subtotal=_rupiah(item.jumlah * item.harga_satuan),
            )
            for item in rincian.baris
        ],
        promo=[
            PromoNotaOut(
                id_promo=item.id_promo, nama_promo=item.promo.nama_promo,
                nominal_potongan=item.nominal_potongan,
            )
            for item in sorted(rincian.promo, key=lambda item: item.id_promo)
        ],
        ringkasan=_ringkasan(rincian), pembayaran=pembayaran,
    )


def _ambil_member(session: Session, id_pelanggan: int | None) -> Pelanggan | None:
    if id_pelanggan is None:
        return None
    member = pelanggan.ambil_pelanggan(session, id_pelanggan)
    if member is None:
        raise InputKasirTidakValid("id_pelanggan", "Member tidak ditemukan")
    return member


def _atur_member_draft(nota: Transaksi, member: Pelanggan | None) -> None:
    nota.pelanggan = member
    nota.poin_ditawarkan = _member_aktif(member) and member.saldo_poin > 0
    nota.status_penggunaan_poin = "belum_dipilih" if nota.poin_ditawarkan else "tidak_berlaku"


def buat_nota(session: Session, pengguna: PenggunaInternal, id_pelanggan: int | None) -> NotaOut:
    minimum = 1
    awalan_sebelumnya = None
    for _ in range(3):
        try:
            toko = _toko_karyawan(session, pengguna)
            member = _ambil_member(session, id_pelanggan)
            sekarang = dao.waktu_server(session)
            awalan = f"{toko.kode_lokasi}-{sekarang:%Y%m%d}-"
            if len(awalan) + 4 > 30:
                raise InputKasirTidakValid("id_lokasi", "Kode lokasi terlalu panjang untuk nomor nota")
            terakhir = transaksi.nomor_nota_terakhir(session, awalan)
            if awalan != awalan_sebelumnya:
                minimum = 1
            urutan = max(minimum, int(terakhir.removeprefix(awalan)) + 1 if terakhir else 1)
            if urutan > 9999:
                raise KonflikKasir("Nomor nota harian sudah mencapai batas")
            nota = Transaksi(
                nomor_nota=f"{awalan}{urutan:04d}", tanggal_transaksi=sekarang, created_at=sekarang,
                id_lokasi=toko.id_lokasi, created_by=pengguna.id_pengguna, status_transaksi="draft",
            )
            _atur_member_draft(nota, member)
            dao.tambah_nota(session, nota)
            respons = _keluaran(RincianNota(nota, [], []))
            session.commit()
            return respons
        except IntegrityError as error:
            session.rollback()
            if error.orig.args[0] != 1062:
                raise
            awalan_sebelumnya, minimum = awalan, urutan + 1
        except Exception:
            session.rollback()
            raise
    raise KonflikKasir("Nomor nota berbenturan, silakan coba lagi")


def _pastikan_akses(pengguna: PenggunaInternal, nota: Transaksi) -> None:
    if pengguna.peran_akses == "owner":
        return
    if pengguna.peran_akses != "karyawan" or pengguna.id_lokasi != nota.id_lokasi:
        raise AksesKasirDitolak("Akses ditolak untuk lokasi ini")


def ambil_nota(session: Session, pengguna: PenggunaInternal, id_transaksi: int) -> NotaOut:
    nota = transaksi.ambil_nota_lengkap(session, id_transaksi)
    if nota is None:
        raise DataKasirTidakDitemukan("Nota tidak ditemukan")
    _pastikan_akses(pengguna, nota)
    return _keluaran(RincianNota(nota, nota.daftar_detail, nota.daftar_promo))


def daftar_nota(
    session: Session,
    pengguna: PenggunaInternal,
    *,
    id_lokasi: int | None,
    status: str | None,
    cari: str | None,
    batas: int,
    offset: int,
) -> DaftarNotaOut:
    # Karyawan selalu dibatasi ke toko penempatannya; id_lokasi dari request diabaikan.
    # Owner boleh semua lokasi atau memilih satu lokasi.
    if pengguna.peran_akses == "karyawan":
        if pengguna.id_lokasi is None:
            raise AksesKasirDitolak("Akun karyawan belum memiliki toko penempatan")
        id_lokasi = pengguna.id_lokasi
    elif pengguna.peran_akses != "owner":
        raise AksesKasirDitolak("Akses ditolak untuk peran ini")

    cari = cari.strip() if cari else None
    filter_ = {"id_lokasi": id_lokasi, "status": status, "cari": cari}
    daftar = transaksi.daftar_transaksi(session, batas=batas, lewati=offset, **filter_)
    total = transaksi.hitung_transaksi(session, **filter_)

    id_nota = [nota.id_transaksi for nota in daftar]
    nilai_barang = transaksi.nilai_barang_per_nota(session, id_nota)
    potongan_promo = transaksi.potongan_promo_per_nota(session, id_nota)

    data = []
    for nota in daftar:
        jumlah_baris, subtotal, potongan_barang = nilai_barang.get(nota.id_transaksi, (0, NOL, NOL))
        if nota.status_transaksi == "selesai" and nota.jumlah_pembayaran is not None:
            total_bayar = nota.jumlah_pembayaran
        else:
            sisa = subtotal - potongan_barang - potongan_promo.get(nota.id_transaksi, NOL)
            total_bayar = _rupiah(sisa)  # sama dengan _ringkasan(...).sisa_tagihan
        data.append(NotaRingkasOut(
            id_transaksi=nota.id_transaksi, nomor_nota=nota.nomor_nota,
            status_transaksi=nota.status_transaksi, tanggal_transaksi=nota.tanggal_transaksi,
            id_lokasi=nota.id_lokasi, kode_lokasi=nota.lokasi.kode_lokasi,
            nama_lokasi=nota.lokasi.nama_lokasi,
            pelanggan=MemberOut.model_validate(nota.pelanggan) if nota.pelanggan else None,
            nama_pembuat=nota.pembuat.nama_lengkap, jumlah_baris=jumlah_baris,
            total_bayar=total_bayar,
        ))
    return DaftarNotaOut(data=data, total=total)


@contextmanager
def _ubah_nota(
    session: Session, pengguna: PenggunaInternal, id_transaksi: int, *, finalisasi: bool = False,
) -> Iterator[RincianNota]:
    with session.begin_nested():
        wajib_karyawan(pengguna)
        nota = transaksi.kunci_transaksi(session, id_transaksi, termasuk_dihapus=True)
        if nota is None:
            raise DataKasirTidakDitemukan("Nota tidak ditemukan")
        _pastikan_akses(pengguna, nota)
        if finalisasi and nota.status_transaksi == "selesai" and nota.deleted_at is None:
            raise KonflikKasir("Nota sudah selesai")
        if nota.status_transaksi != "draft" or nota.deleted_at is not None:
            raise KonflikKasir("Nota sudah tidak berstatus draft")
        _toko_karyawan(session, pengguna)
        rincian = RincianNota(
            nota, dao.baris_nota_terkunci(session, id_transaksi),
            dao.promo_nota_terkunci(session, id_transaksi),
        )
        yield rincian
        nota.updated_by = pengguna.id_pengguna
        nota.updated_at = dao.waktu_server(session)
    try:
        session.commit()
    except Exception:
        session.rollback()
        raise


def ubah_member(
    session: Session, pengguna: PenggunaInternal, id_transaksi: int, id_pelanggan: int | None
) -> NotaOut:
    with _ubah_nota(session, pengguna, id_transaksi) as rincian:
        _atur_member_draft(rincian.nota, _ambil_member(session, id_pelanggan))
        return _keluaran(rincian)


def _barang_untuk_nota(
    session: Session, rincian: RincianNota, id_persediaan: int
) -> tuple[Persediaan, Produk]:
    barang = persediaan.kunci_persediaan(session, id_persediaan)
    if barang is None or barang.id_lokasi != rincian.nota.id_lokasi:
        raise InputKasirTidakValid("id_persediaan", "Persediaan harus berasal dari toko nota")
    produk = dao.produk_terkini(session, barang.id_produk)
    if produk.status_produk != STATUS_DIJUAL:
        raise InputKasirTidakValid("id_persediaan", "Produk tidak berstatus Dijual")
    return barang, produk


def _cek_jumlah_tersedia(barang: Persediaan, jumlah: int) -> None:
    if jumlah > barang.stok_tersedia:
        raise KonflikKasir(f"Stok tidak cukup untuk {barang.produk.sku}")


def _cek_potongan(potongan: Decimal, harga: Decimal) -> None:
    if potongan > harga:
        raise InputKasirTidakValid("potongan_per_produk", "Potongan tidak boleh melebihi harga satuan")


def _usia_baris(produk: Produk, usia: int | None) -> int:
    rentang = produk.rentang_usia
    if usia is None:
        return rentang.usia_awal
    if usia < rentang.usia_awal or (rentang.usia_akhir is not None and usia > rentang.usia_akhir):
        label = f"{rentang.usia_awal}+" if rentang.usia_akhir is None else f"{rentang.usia_awal}–{rentang.usia_akhir}"
        raise InputKasirTidakValid("usia_pengguna", f"Usia pengguna harus dalam rentang {label} tahun")
    return usia


def tambah_baris(
    session: Session, pengguna: PenggunaInternal, id_transaksi: int, data: BarisBaruIn
) -> NotaOut:
    with _ubah_nota(session, pengguna, id_transaksi) as rincian:
        barang, produk = _barang_untuk_nota(session, rincian, data.id_persediaan)
        usia = _usia_baris(produk, data.usia_pengguna)
        harga = produk.harga_jual
        _cek_potongan(data.potongan_per_produk, harga)
        serak = [item for item in rincian.baris if item.id_persediaan == barang.id_persediaan]
        _cek_jumlah_tersedia(barang, data.jumlah + sum(item.jumlah for item in serak))
        cocok = next((
            item for item in serak
            if (item.usia_pengguna, item.harga_satuan, item.potongan_per_produk)
            == (usia, harga, data.potongan_per_produk)
        ), None)
        if cocok is None:
            cocok = DetailTransaksi(
                id_transaksi=id_transaksi, persediaan=barang, id_persediaan=barang.id_persediaan,
                no_baris=transaksi.nomor_baris_berikutnya(session, id_transaksi, terkunci=True),
                jumlah=data.jumlah, usia_pengguna=usia, harga_satuan=harga,
                biaya_per_produk=barang.biaya_rata_rata, potongan_per_produk=data.potongan_per_produk,
            )
            session.add(cocok)
            rincian.baris.append(cocok)
        else:
            cocok.jumlah += data.jumlah
        _hitung_ulang_promo(rincian)
        return _keluaran(rincian)


def _baris(rincian: RincianNota, no_baris: int) -> DetailTransaksi:
    item = next((item for item in rincian.baris if item.no_baris == no_baris), None)
    if item is None:
        raise DataKasirTidakDitemukan("Baris nota tidak ditemukan")
    return item


def ubah_baris(
    session: Session, pengguna: PenggunaInternal, id_transaksi: int, no_baris: int,
    data: BarisUbahIn,
) -> NotaOut:
    with _ubah_nota(session, pengguna, id_transaksi) as rincian:
        item = _baris(rincian, no_baris)
        barang, produk = _barang_untuk_nota(session, rincian, item.id_persediaan)
        perubahan = data.model_dump(exclude_unset=True)
        jumlah = perubahan.get("jumlah", item.jumlah)
        potongan = perubahan.get("potongan_per_produk", item.potongan_per_produk)
        usia = (_usia_baris(produk, perubahan["usia_pengguna"])
                if "usia_pengguna" in perubahan else item.usia_pengguna)
        _cek_potongan(potongan, item.harga_satuan)
        lain = sum(
            baris.jumlah for baris in rincian.baris
            if baris.id_persediaan == item.id_persediaan and baris.no_baris != no_baris
        )
        _cek_jumlah_tersedia(barang, jumlah + lain)
        item.jumlah, item.potongan_per_produk, item.usia_pengguna = jumlah, potongan, usia
        _hitung_ulang_promo(rincian)
        return _keluaran(rincian)


def hapus_baris(
    session: Session, pengguna: PenggunaInternal, id_transaksi: int, no_baris: int
) -> NotaOut:
    with _ubah_nota(session, pengguna, id_transaksi) as rincian:
        item = _baris(rincian, no_baris)
        rincian.baris.remove(item)
        session.delete(item)
        _hitung_ulang_promo(rincian)
        return _keluaran(rincian)


def pasang_promo(
    session: Session, pengguna: PenggunaInternal, id_transaksi: int, id_promo: int
) -> NotaOut:
    with _ubah_nota(session, pengguna, id_transaksi) as rincian:
        if not any(item.id_promo == id_promo for item in rincian.promo):
            master = promo.ambil_promo(session, id_promo)
            if master is None:
                raise DataKasirTidakDitemukan("Promo tidak ditemukan")
            item = TransaksiPromo(
                id_transaksi=id_transaksi, id_promo=id_promo, promo=master, nominal_potongan=NOL,
            )
            session.add(item)
            rincian.promo.append(item)
        _hitung_ulang_promo(rincian)
        return _keluaran(rincian)


def lepas_promo(
    session: Session, pengguna: PenggunaInternal, id_transaksi: int, id_promo: int
) -> NotaOut:
    with _ubah_nota(session, pengguna, id_transaksi) as rincian:
        item = next((item for item in rincian.promo if item.id_promo == id_promo), None)
        if item is None:
            raise DataKasirTidakDitemukan("Promo tidak terpasang pada nota")
        rincian.promo.remove(item)
        session.delete(item)
        _hitung_ulang_promo(rincian)
        return _keluaran(rincian)


def _kurangi_stok(session: Session, rincian: RincianNota, id_pengguna: int) -> None:
    jumlah_per_rak = Counter()
    for item in rincian.baris:
        jumlah_per_rak[item.id_persediaan] += item.jumlah
    for id_persediaan, jumlah in sorted(jumlah_per_rak.items()):
        barang = persediaan.kunci_persediaan(session, id_persediaan)
        if barang is None or barang.id_lokasi != rincian.nota.id_lokasi:
            raise KonflikKasir("Persediaan nota sudah tidak tersedia di toko ini")
        _cek_jumlah_tersedia(barang, jumlah)
        barang.stok_total -= jumlah
        barang.diperbarui_oleh = id_pengguna


def _terapkan_poin(
    nota: Transaksi, member: Pelanggan | None, sisa: Decimal, data: SelesaikanNotaIn
) -> Decimal:
    dipakai = data.poin_digunakan
    if not data.gunakan_poin and dipakai:
        raise InputKasirTidakValid("poin_digunakan", "Poin harus nol jika tidak digunakan")
    saldo = member.saldo_poin if _member_aktif(member) else None
    if dipakai > _poin_maksimal(saldo or 0, sisa):
        raise InputKasirTidakValid("poin_digunakan", "Poin melebihi batas yang dapat digunakan")

    nota.potongan_poin = _rupiah(Decimal(dipakai * NILAI_POIN))
    total_bayar = sisa - nota.potongan_poin
    nota.poin_diperoleh = int(total_bayar // RUPIAH_PER_POIN_BARU) if saldo is not None else 0
    nota.poin_digunakan = dipakai
    nota.poin_ditawarkan = bool(saldo)
    nota.status_penggunaan_poin = "tidak_berlaku"
    if saldo:
        nota.status_penggunaan_poin = "gunakan" if data.gunakan_poin else "tidak_gunakan"
    nota.saldo_poin_sebelum = saldo
    nota.saldo_poin_sesudah = None
    if saldo is not None:
        saldo_baru = saldo - dipakai + nota.poin_diperoleh
        if saldo_baru > BATAS_SALDO_DB:
            raise InputKasirTidakValid("poin_digunakan", "Saldo poin melampaui batas penyimpanan")
        nota.saldo_poin_sesudah = saldo_baru
        member.saldo_poin = saldo_baru
    return total_bayar


def selesaikan_nota(
    session: Session, pengguna: PenggunaInternal, id_transaksi: int, data: SelesaikanNotaIn,
) -> NotaOut:
    with _ubah_nota(session, pengguna, id_transaksi, finalisasi=True) as rincian:
        nota = rincian.nota
        if not rincian.baris:
            raise KonflikKasir("Nota belum berisi barang")
        _kurangi_stok(session, rincian, pengguna.id_pengguna)
        _hitung_ulang_promo(rincian)
        sisa = _ringkasan(rincian).sisa_tagihan
        member = None
        if nota.id_pelanggan is not None:
            member = pelanggan.kunci_pelanggan(session, nota.id_pelanggan)
            nota.pelanggan = member
        total_bayar = _terapkan_poin(nota, member, sisa, data)
        if total_bayar > BATAS_UANG_DB:
            raise InputKasirTidakValid("id_metode_pembayaran", "Total bayar melampaui batas penyimpanan")
        metode = metode_pembayaran.ambil_metode(session, data.id_metode_pembayaran)
        if metode is None:
            raise InputKasirTidakValid("id_metode_pembayaran", "Metode pembayaran tidak ditemukan")
        if metode.nama_metode.casefold() == "tunai":
            if data.uang_diterima is None or data.uang_diterima < total_bayar:
                raise InputKasirTidakValid("uang_diterima", "Uang tunai wajib cukup untuk total bayar")
        elif not data.referensi_pembayaran:
            raise InputKasirTidakValid("referensi_pembayaran", "Referensi pembayaran wajib untuk non-tunai")

        sekarang = dao.waktu_server(session)
        nota.metode_pembayaran = metode
        nota.id_metode_pembayaran = metode.id_metode_pembayaran
        nota.tanggal_pembayaran = nota.dikonfirmasi_pada = sekarang
        nota.jumlah_pembayaran = total_bayar
        nota.referensi_pembayaran = data.referensi_pembayaran or None
        nota.status_transaksi = "selesai"
        return _keluaran(rincian)


def batalkan_nota(session: Session, pengguna: PenggunaInternal, id_transaksi: int) -> NotaOut:
    with _ubah_nota(session, pengguna, id_transaksi) as rincian:
        rincian.nota.status_transaksi = "dibatalkan"
        return _keluaran(rincian)
