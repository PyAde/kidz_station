"""Pemetaan skema MySQL; tidak membuat atau memigrasikan tabel."""
from datetime import date, datetime
from decimal import Decimal
from sqlalchemy import Boolean, CheckConstraint, Computed, Date, DateTime, ForeignKey, Integer, Numeric, String, UniqueConstraint, func, text
from sqlalchemy.dialects.mysql import TIMESTAMP
from sqlalchemy.schema import FetchedValue
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column

class Base(DeclarativeBase):
    pass

class RentangUsia(Base):
    __tablename__ = 'rentang_usia'
    __table_args__ = (UniqueConstraint('usia_awal', 'batas_akhir_kunci', name='uq_rentang_usia'), CheckConstraint('usia_awal >= 0', name='ck_rentang_awal'), CheckConstraint('usia_akhir IS NULL OR usia_akhir >= usia_awal', name='ck_rentang_akhir'))
    id_rentang_usia: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    usia_awal: Mapped[int]
    usia_akhir: Mapped[int | None]
    batas_akhir_kunci: Mapped[str | None] = mapped_column(String(20), Computed("COALESCE(CAST(usia_akhir AS CHAR(10)), 'tidak ada')", persisted=True))

class Produk(Base):
    __tablename__ = 'produk'
    __table_args__ = (UniqueConstraint('sku', name='uq_produk_sku'), CheckConstraint('harga_jual >= 0', name='ck_produk_harga'), CheckConstraint("status_produk IN ('aktif', 'ditarik')", name='ck_produk_status'))
    id_produk: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    nama_kategori: Mapped[str] = mapped_column(String(100))
    id_rentang_usia: Mapped[int] = mapped_column(ForeignKey('rentang_usia.id_rentang_usia', name='fk_produk_rentang'))
    sku: Mapped[str] = mapped_column(String(50))
    nama_produk: Mapped[str] = mapped_column(String(150))
    merek: Mapped[str] = mapped_column(String(100))
    target_produk: Mapped[str] = mapped_column(String(20), server_default='Uniseks')
    harga_jual: Mapped[Decimal] = mapped_column(Numeric(12,2))
    status_produk: Mapped[str] = mapped_column(String(20), server_default='aktif')

class Lokasi(Base):
    __tablename__ = 'lokasi'
    __table_args__ = (UniqueConstraint('kode_lokasi', name='uq_lokasi_kode'), CheckConstraint("jenis_lokasi IN ('toko', 'gudang')", name='ck_lokasi_jenis'), CheckConstraint('aktif IN (0, 1)', name='ck_lokasi_aktif'), CheckConstraint('penjualan_online IN (0, 1)', name='ck_lokasi_online'), CheckConstraint("jenis_lokasi <> 'gudang' OR penjualan_online = FALSE", name='ck_gudang_online'))
    id_lokasi: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    kode_lokasi: Mapped[str] = mapped_column(String(20))
    nama_lokasi: Mapped[str] = mapped_column(String(100))
    jenis_lokasi: Mapped[str] = mapped_column(String(10), server_default='toko')
    alamat_lokasi: Mapped[str] = mapped_column(String(255))
    no_telepon: Mapped[str | None] = mapped_column(String(20))
    aktif: Mapped[bool] = mapped_column(Boolean, server_default=text('true'))
    penjualan_online: Mapped[bool] = mapped_column(Boolean, server_default=text('false'))

class Persediaan(Base):
    __tablename__ = 'persediaan'
    __table_args__ = (UniqueConstraint('id_lokasi', 'kode_rak', 'id_produk', name='uq_persediaan_posisi'), CheckConstraint('stok >= 0', name='ck_persediaan_stok'), CheckConstraint('stok_cadangan >= 0 AND stok_cadangan <= stok', name='ck_persediaan_cadangan'), CheckConstraint('stok_minimum >= 0', name='ck_persediaan_min'), CheckConstraint('biaya_rata_rata >= 0', name='ck_persediaan_biaya'))
    id_persediaan: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    id_lokasi: Mapped[int] = mapped_column(ForeignKey('lokasi.id_lokasi', name='fk_persediaan_lokasi'))
    id_produk: Mapped[int] = mapped_column(ForeignKey('produk.id_produk', name='fk_persediaan_produk'))
    kode_rak: Mapped[str] = mapped_column(String(20))
    stok: Mapped[int] = mapped_column(server_default='0')
    stok_cadangan: Mapped[int] = mapped_column(server_default='0')
    stok_minimum: Mapped[int] = mapped_column(server_default='0')
    biaya_rata_rata: Mapped[Decimal] = mapped_column(Numeric(14,4), server_default='0')
    diperbarui_pada: Mapped[datetime] = mapped_column(TIMESTAMP(), server_default=text('CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP'), server_onupdate=FetchedValue())

class Pelanggan(Base):
    __tablename__ = 'pelanggan'
    __table_args__ = (UniqueConstraint('nomor_member', name='uq_pelanggan_member'), CheckConstraint("status_member IN ('aktif', 'nonaktif')", name='ck_pelanggan_status'), CheckConstraint('saldo_poin >= 0', name='ck_pelanggan_saldo'))
    id_pelanggan: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    nomor_member: Mapped[str] = mapped_column(String(30))
    nama_pelanggan: Mapped[str] = mapped_column(String(100))
    no_telepon: Mapped[str | None] = mapped_column(String(20))
    tanggal_lahir: Mapped[date | None] = mapped_column(Date)
    tanggal_daftar: Mapped[date] = mapped_column(Date)
    status_member: Mapped[str] = mapped_column(String(15), server_default='aktif')
    saldo_poin: Mapped[int] = mapped_column(server_default='0')

class Pegawai(Base):
    __tablename__ = 'pegawai'
    __table_args__ = (UniqueConstraint('akun_database', name='uq_pegawai_akun'), CheckConstraint('status_jabatan IN (0, 1)', name='ck_pegawai_status'), CheckConstraint("peran_akses IN ('owner', 'staff', 'karyawan')", name='ck_pegawai_peran'), CheckConstraint("(peran_akses = 'owner' AND id_lokasi IS NULL) OR (peran_akses IN ('staff', 'karyawan') AND id_lokasi IS NOT NULL)", name='ck_pegawai_penempatan'), CheckConstraint("akun_database <> '' AND akun_database NOT LIKE '%@%'", name='ck_pegawai_akun'))
    id_pegawai: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    nama_pegawai: Mapped[str] = mapped_column(String(100))
    jabatan: Mapped[str] = mapped_column(String(50))
    status_jabatan: Mapped[bool] = mapped_column(Boolean, server_default=text('true'))
    akun_database: Mapped[str] = mapped_column(String(32, collation='utf8mb4_bin'))
    peran_akses: Mapped[str] = mapped_column(String(12))
    id_lokasi: Mapped[int | None] = mapped_column(ForeignKey('lokasi.id_lokasi', name='fk_pegawai_lokasi'))

class Penjualan(Base):
    __tablename__ = 'penjualan'
    __table_args__ = (UniqueConstraint('nomor_transaksi', name='uq_penjualan_nomor'), CheckConstraint("status_penjualan IN ('draft', 'selesai', 'dibatalkan')", name='ck_penjualan_status'), CheckConstraint("asal_transaksi IN ('toko', 'online')", name='ck_asal_transaksi'), CheckConstraint('poin_ditawarkan IN (0, 1)', name='ck_penjualan_tawaran'), CheckConstraint("keputusan_poin IN ('belum_dipilih', 'gunakan', 'tidak_gunakan', 'tidak_berlaku')", name='ck_penjualan_keputusan'), CheckConstraint('poin_digunakan >= 0 AND poin_diperoleh >= 0 AND potongan_poin >= 0', name='ck_penjualan_poin'), CheckConstraint('(saldo_poin_sebelum IS NULL OR saldo_poin_sebelum >= 0) AND (saldo_poin_sesudah IS NULL OR saldo_poin_sesudah >= 0)', name='ck_penjualan_saldo'), CheckConstraint('jumlah_pembayaran IS NULL OR jumlah_pembayaran >= 0', name='ck_penjualan_bayar'), CheckConstraint("status_penjualan <> 'selesai' OR (id_difinalisasi_oleh IS NOT NULL AND tanggal_pembayaran IS NOT NULL AND metode_pembayaran IS NOT NULL AND metode_pembayaran <> '' AND jumlah_pembayaran IS NOT NULL AND dikonfirmasi_pada IS NOT NULL AND keputusan_poin <> 'belum_dipilih')", name='ck_penjualan_selesai'))
    id_penjualan: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    nomor_transaksi: Mapped[str] = mapped_column(String(30))
    tanggal_penjualan: Mapped[datetime] = mapped_column(DateTime(timezone=False))
    id_lokasi: Mapped[int] = mapped_column(ForeignKey('lokasi.id_lokasi', name='fk_penjualan_lokasi'))
    id_pelanggan: Mapped[int | None] = mapped_column(ForeignKey('pelanggan.id_pelanggan', name='fk_penjualan_pelanggan'))
    id_pegawai: Mapped[int] = mapped_column(ForeignKey('pegawai.id_pegawai', name='fk_penjualan_pembuat'))
    id_difinalisasi_oleh: Mapped[int | None] = mapped_column(ForeignKey('pegawai.id_pegawai', name='fk_penjualan_penyelesai'))
    asal_transaksi: Mapped[str] = mapped_column(String(10), server_default='toko')
    status_penjualan: Mapped[str] = mapped_column(String(15), server_default='draft')
    poin_ditawarkan: Mapped[bool] = mapped_column(Boolean, server_default=text('false'))
    keputusan_poin: Mapped[str] = mapped_column(String(20), server_default='belum_dipilih')
    dikonfirmasi_pada: Mapped[datetime | None] = mapped_column(DateTime(timezone=False))
    saldo_poin_sebelum: Mapped[int | None]
    poin_digunakan: Mapped[int] = mapped_column(server_default='0')
    poin_diperoleh: Mapped[int] = mapped_column(server_default='0')
    saldo_poin_sesudah: Mapped[int | None]
    potongan_poin: Mapped[Decimal] = mapped_column(Numeric(12,2), server_default='0')
    tanggal_pembayaran: Mapped[datetime | None] = mapped_column(DateTime(timezone=False))
    metode_pembayaran: Mapped[str | None] = mapped_column(String(20))
    jumlah_pembayaran: Mapped[Decimal | None] = mapped_column(Numeric(12,2))
    referensi_pembayaran: Mapped[str | None] = mapped_column(String(100))

class DetailPenjualan(Base):
    __tablename__ = 'detail_penjualan'
    __table_args__ = (CheckConstraint('no_baris > 0', name='ck_detail_baris'), CheckConstraint('jumlah > 0', name='ck_detail_jumlah'), CheckConstraint('harga_satuan >= 0', name='ck_detail_harga'), CheckConstraint('usia_pengguna >= 0', name='ck_detail_usia'), CheckConstraint('biaya_per_produk >= 0', name='ck_detail_biaya'), CheckConstraint('potongan_per_produk >= 0 AND potongan_per_produk <= harga_satuan', name='ck_detail_diskon'))
    id_penjualan: Mapped[int] = mapped_column(ForeignKey('penjualan.id_penjualan', name='fk_detail_penjualan'), primary_key=True)
    no_baris: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=False)
    id_persediaan: Mapped[int] = mapped_column(ForeignKey('persediaan.id_persediaan', name='fk_detail_persediaan'))
    jumlah: Mapped[int]
    harga_satuan: Mapped[Decimal] = mapped_column(Numeric(12,2))
    usia_pengguna: Mapped[int]
    biaya_per_produk: Mapped[Decimal] = mapped_column(Numeric(14,4), server_default='0')
    potongan_per_produk: Mapped[Decimal] = mapped_column(Numeric(12,2), server_default='0')
