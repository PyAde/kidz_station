-- Kidz Station: revisi 11 tabel berdasarkan SQL Checklist Notion.
-- Diselaraskan kembali pada 15 November 2026.
-- Revisi 22 November 2026: pelanggan.no_telepon menjadi wajib (NOT NULL)
-- dan unik (uq_pelanggan_telepon) agar kasir dapat mencari member lewat
-- nomor telepon. Format disimpan angka saja diawali 08, misalnya
-- 081234567890; format divalidasi aplikasi, bukan oleh CHECK database.
-- Sumber: https://app.notion.com/p/3fba4cadaf1d8154b2a4dfdaaee61de7
-- Acuan yang dipakai adalah bagian Sintaks SQL (11 CREATE TABLE),
-- bukan daftar tujuh tabel lama yang masih tertulis pada checklist awal.
--
-- Nama dan nilai mengikuti catatan Notion:
-- rentang_usia.batas_akhir_umur; persediaan.batas_stok_minimum;
-- lokasi.jenis_lokasi = Toko/Gudang;
-- produk.status_produk = Dijual/Tidak Dijual;
-- promo.jenis_diskon VARCHAR(20).
-- Ini berbeda dari beberapa nama/nilai pada versi berbasis laporan.
-- Cocokkan ORM, filter API, dan schema database sebelum memakai versi ini.
--
-- Perbaikan teknis dan penyesuaian ruang lingkup:
-- 1. Titik koma dan urutan tabel dirapikan mengikuti ketergantungan foreign key.
-- 2. persediaan.diperbarui_oleh merujuk pengguna_internal.id_pengguna,
--    menggantikan pegawai.id_pegawai yang tidak ada pada rancangan 11 tabel.
-- 3. Status member ' nonaktif' diperbaiki menjadi 'nonaktif'.
-- 4. penjualan_online dan constraint terkait tidak disertakan:
--    pembelian hanya di toko; website publik untuk katalog dan stok.
-- 5. lokasi.aktif dibatasi 0/1 melalui ck_lokasi_aktif.
-- 6. Seluruh tabel memakai InnoDB. Charset/collation mengikuti bawaan database,
--    termasuk CAST tanpa deklarasi charset, sesuai keputusan sebelumnya.
--
-- PERUNTUKAN: membuat struktur pada database kidz_station tanpa tabel-tabel ini.
-- Ini BUKAN skrip migrasi untuk database Aiven yang sudah memiliki 11 tabel.
-- Tidak ada DROP, ALTER, INSERT, UPDATE data, atau DELETE dalam file ini.
-- CREATE TABLE tanpa IF NOT EXISTS agar struktur lama tidak terlewat diam-diam.
-- Jalankan setiap pernyataan secara utuh sampai tanda titik koma.
--
-- Ringkasan: 11 tabel, 87 kolom, 15 foreign key, dan 34 CHECK.
-- Stok siap jual = stok_total - stok_disisihkan.
-- Stok menipis jika stok siap jual <= batas_stok_minimum.
-- Aturan lintas tabel, hak akses, perhitungan promo/poin, serta finalisasi stok,
-- pembayaran, audit dan status nota tetap memerlukan proses backend yang atomik.
-- Kolom audit pengubah menyimpan pembaruan terakhir, bukan seluruh riwayat.

CREATE DATABASE IF NOT EXISTS kidz_station;

USE kidz_station;

CREATE TABLE rentang_usia (
    id_rentang_usia INT NOT NULL PRIMARY KEY AUTO_INCREMENT,
    usia_awal INT NOT NULL,
    usia_akhir INT DEFAULT NULL,
    batas_akhir_umur VARCHAR(20)
        GENERATED ALWAYS AS (
            COALESCE(
                CAST(usia_akhir AS CHAR(10)),
                'tidak ada'
            )
        ) STORED,

    UNIQUE KEY uq_rentang_usia (usia_awal, batas_akhir_umur),

    CONSTRAINT ck_rentang_awal
        CHECK (usia_awal >= 0),

    CONSTRAINT ck_rentang_akhir
        CHECK (
            usia_akhir IS NULL
            OR usia_akhir >= usia_awal
        )
) ENGINE=InnoDB;

CREATE TABLE produk (
    id_produk INT NOT NULL PRIMARY KEY AUTO_INCREMENT,
    nama_kategori VARCHAR(100) NOT NULL,
    id_rentang_usia INT NOT NULL,
    sku VARCHAR(50) NOT NULL,
    nama_produk VARCHAR(150) NOT NULL,
    merek VARCHAR(100) NOT NULL,
    jenis_kelamin_sasaran VARCHAR(20) NOT NULL DEFAULT 'Semua',
    harga_jual DECIMAL(12,2) NOT NULL,
    status_produk VARCHAR(20) NOT NULL DEFAULT 'Dijual',

    UNIQUE KEY uq_produk_sku (sku),

    KEY fk_produk_rentang (id_rentang_usia),

    CONSTRAINT fk_produk_rentang
        FOREIGN KEY (id_rentang_usia)
        REFERENCES rentang_usia (id_rentang_usia),

    CONSTRAINT ck_produk_harga
        CHECK (harga_jual >= 0),

    CONSTRAINT ck_produk_status
        CHECK (status_produk IN ('Dijual', 'Tidak Dijual'))
) ENGINE=InnoDB;

CREATE TABLE lokasi (
    id_lokasi INT NOT NULL PRIMARY KEY AUTO_INCREMENT,
    kode_lokasi VARCHAR(20) NOT NULL,
    nama_lokasi VARCHAR(100) NOT NULL,
    jenis_lokasi VARCHAR(10) NOT NULL DEFAULT 'Toko',
    alamat_lokasi VARCHAR(255) NOT NULL,
    no_telepon VARCHAR(20) DEFAULT NULL,
    aktif TINYINT NOT NULL DEFAULT 1,

    UNIQUE KEY uq_lokasi_kode (kode_lokasi),

    CONSTRAINT ck_lokasi_jenis
        CHECK (jenis_lokasi IN ('Toko', 'Gudang')),

    CONSTRAINT ck_lokasi_aktif
        CHECK (aktif IN (0, 1))
) ENGINE=InnoDB;

CREATE TABLE pelanggan (
    id_pelanggan INT NOT NULL PRIMARY KEY AUTO_INCREMENT,
    nomor_member VARCHAR(30) NOT NULL,
    nama_pelanggan VARCHAR(100) NOT NULL,
    no_telepon VARCHAR(20) NOT NULL,
    tanggal_lahir DATE DEFAULT NULL,
    tanggal_daftar DATE NOT NULL,
    status_member VARCHAR(15) NOT NULL DEFAULT 'aktif',
    saldo_poin INT NOT NULL DEFAULT 0,

    UNIQUE KEY uq_pelanggan_member (nomor_member),

    UNIQUE KEY uq_pelanggan_telepon (no_telepon),

    CONSTRAINT ck_pelanggan_status
        CHECK (status_member IN ('aktif', 'nonaktif')),

    CONSTRAINT ck_pelanggan_saldo
        CHECK (saldo_poin >= 0)
) ENGINE=InnoDB;

CREATE TABLE pengguna_internal (
    id_pengguna INT NOT NULL PRIMARY KEY AUTO_INCREMENT,
    nama_lengkap VARCHAR(100) NOT NULL,
    jabatan VARCHAR(50) NOT NULL,
    status_jabatan TINYINT NOT NULL DEFAULT 1,
    nama_login VARCHAR(50) NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    peran_akses VARCHAR(12) NOT NULL,
    id_lokasi INT DEFAULT NULL,

    UNIQUE KEY uq_pengguna_internal_nama_login (nama_login),

    KEY fk_pengguna_internal_lokasi (id_lokasi),

    CONSTRAINT fk_pengguna_internal_lokasi
        FOREIGN KEY (id_lokasi)
        REFERENCES lokasi (id_lokasi),

    CONSTRAINT ck_pengguna_internal_status
        CHECK (status_jabatan IN (0, 1)),

    CONSTRAINT ck_pengguna_internal_peran
        CHECK (peran_akses IN ('owner', 'staff', 'karyawan')),

    CONSTRAINT ck_pengguna_internal_penempatan
        CHECK (
            (peran_akses = 'owner' AND id_lokasi IS NULL)
            OR (
                peran_akses IN ('staff', 'karyawan')
                AND id_lokasi IS NOT NULL
            )
        ),

    CONSTRAINT ck_pengguna_internal_nama_login
        CHECK (CHAR_LENGTH(TRIM(nama_login)) > 0)
) ENGINE=InnoDB;

CREATE TABLE persediaan (
    id_persediaan INT NOT NULL PRIMARY KEY AUTO_INCREMENT,
    id_lokasi INT NOT NULL,
    id_produk INT NOT NULL,
    kode_rak VARCHAR(20) NOT NULL,
    stok_total INT NOT NULL DEFAULT 0,
    stok_disisihkan INT NOT NULL DEFAULT 0,
    batas_stok_minimum INT NOT NULL DEFAULT 0,
    biaya_rata_rata DECIMAL(14,4) NOT NULL DEFAULT 0.0000,
    diperbarui_oleh INT NOT NULL,
    diperbarui_pada TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP,

    UNIQUE KEY uq_persediaan_posisi (id_lokasi, kode_rak, id_produk),

    KEY fk_persediaan_produk (id_produk),

    CONSTRAINT fk_persediaan_lokasi
        FOREIGN KEY (id_lokasi)
        REFERENCES lokasi (id_lokasi),

    CONSTRAINT fk_persediaan_produk
        FOREIGN KEY (id_produk)
        REFERENCES produk (id_produk),

    CONSTRAINT fk_persediaan_pengubah
        FOREIGN KEY (diperbarui_oleh)
        REFERENCES pengguna_internal (id_pengguna),

    CONSTRAINT ck_persediaan_stok_total
        CHECK (stok_total >= 0),

    CONSTRAINT ck_persediaan_disisihkan
        CHECK (
            stok_disisihkan >= 0
            AND stok_disisihkan <= stok_total
        ),

    CONSTRAINT ck_persediaan_batas_stok
        CHECK (batas_stok_minimum >= 0),

    CONSTRAINT ck_persediaan_biaya
        CHECK (biaya_rata_rata >= 0)
) ENGINE=InnoDB;

CREATE TABLE promo (
    id_promo INT NOT NULL PRIMARY KEY AUTO_INCREMENT,
    nama_promo VARCHAR(100) NOT NULL,
    jenis_diskon VARCHAR(20) NOT NULL,
    nilai_diskon DECIMAL(12,2) NOT NULL,

    CONSTRAINT ck_promo_jenis
        CHECK (jenis_diskon IN ('persen', 'nominal')),

    CONSTRAINT ck_promo_nilai
        CHECK (
            nilai_diskon > 0
            AND (jenis_diskon <> 'persen' OR nilai_diskon <= 100)
        )
) ENGINE=InnoDB;

CREATE TABLE metode_pembayaran (
    id_metode_pembayaran INT NOT NULL PRIMARY KEY AUTO_INCREMENT,
    nama_metode VARCHAR(30) NOT NULL,

    CONSTRAINT uq_metode_pembayaran_nama
        UNIQUE (nama_metode)
) ENGINE=InnoDB;

CREATE TABLE transaksi (
    id_transaksi INT NOT NULL PRIMARY KEY AUTO_INCREMENT,
    nomor_nota VARCHAR(30) NOT NULL,
    tanggal_transaksi DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    id_lokasi INT NOT NULL,
    id_pelanggan INT DEFAULT NULL,
    status_transaksi VARCHAR(15) NOT NULL DEFAULT 'draft',

    created_by INT NOT NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_by INT DEFAULT NULL,
    updated_at DATETIME DEFAULT NULL,
    deleted_by INT DEFAULT NULL,
    deleted_at DATETIME DEFAULT NULL,

    poin_ditawarkan TINYINT NOT NULL DEFAULT 0,
    status_penggunaan_poin VARCHAR(20) NOT NULL DEFAULT 'belum_dipilih',
    dikonfirmasi_pada DATETIME DEFAULT NULL,
    saldo_poin_sebelum INT DEFAULT NULL,
    poin_digunakan INT NOT NULL DEFAULT 0,
    poin_diperoleh INT NOT NULL DEFAULT 0,
    saldo_poin_sesudah INT DEFAULT NULL,
    potongan_poin DECIMAL(12,2) NOT NULL DEFAULT 0.00,

    id_metode_pembayaran INT DEFAULT NULL,
    tanggal_pembayaran DATETIME DEFAULT NULL,
    jumlah_pembayaran DECIMAL(12,2) DEFAULT NULL,
    referensi_pembayaran VARCHAR(100) DEFAULT NULL,

    CONSTRAINT uq_transaksi_nomor_nota
        UNIQUE (nomor_nota),

    CONSTRAINT fk_transaksi_lokasi
        FOREIGN KEY (id_lokasi) REFERENCES lokasi (id_lokasi),

    CONSTRAINT fk_transaksi_pelanggan
        FOREIGN KEY (id_pelanggan) REFERENCES pelanggan (id_pelanggan),

    CONSTRAINT fk_transaksi_pembuat
        FOREIGN KEY (created_by) REFERENCES pengguna_internal (id_pengguna),

    CONSTRAINT fk_transaksi_pengubah
        FOREIGN KEY (updated_by) REFERENCES pengguna_internal (id_pengguna),

    CONSTRAINT fk_transaksi_penghapus
        FOREIGN KEY (deleted_by) REFERENCES pengguna_internal (id_pengguna),

    CONSTRAINT fk_transaksi_metode
        FOREIGN KEY (id_metode_pembayaran)
        REFERENCES metode_pembayaran (id_metode_pembayaran),

    CONSTRAINT ck_transaksi_status
        CHECK (status_transaksi IN ('draft', 'selesai', 'dibatalkan')),

    CONSTRAINT ck_transaksi_audit_update
        CHECK ((updated_by IS NULL) = (updated_at IS NULL)),

    CONSTRAINT ck_transaksi_audit_delete
        CHECK ((deleted_by IS NULL) = (deleted_at IS NULL)),

    CONSTRAINT ck_transaksi_tawaran
        CHECK (poin_ditawarkan IN (0, 1)),

    CONSTRAINT ck_transaksi_keputusan
        CHECK (
            status_penggunaan_poin IN (
                'belum_dipilih', 'gunakan', 'tidak_gunakan', 'tidak_berlaku'
            )
        ),

    CONSTRAINT ck_transaksi_poin
        CHECK (
            poin_digunakan >= 0
            AND poin_diperoleh >= 0
            AND potongan_poin >= 0
        ),

    CONSTRAINT ck_transaksi_saldo
        CHECK (
            (saldo_poin_sebelum IS NULL OR saldo_poin_sebelum >= 0)
            AND (saldo_poin_sesudah IS NULL OR saldo_poin_sesudah >= 0)
        ),

    CONSTRAINT ck_transaksi_jumlah_bayar
        CHECK (jumlah_pembayaran IS NULL OR jumlah_pembayaran >= 0),

    CONSTRAINT ck_transaksi_selesai
        CHECK (
            status_transaksi <> 'selesai'
            OR (
                id_metode_pembayaran IS NOT NULL
                AND tanggal_pembayaran IS NOT NULL
                AND jumlah_pembayaran IS NOT NULL
                AND dikonfirmasi_pada IS NOT NULL
                AND status_penggunaan_poin <> 'belum_dipilih'
            )
        )
) ENGINE=InnoDB;

CREATE TABLE detail_transaksi (
    id_transaksi INT NOT NULL,
    no_baris INT NOT NULL,
    id_persediaan INT NOT NULL,
    jumlah INT NOT NULL,
    harga_satuan DECIMAL(12,2) NOT NULL,
    usia_pengguna INT NOT NULL,
    biaya_per_produk DECIMAL(14,4) NOT NULL DEFAULT 0.0000,
    potongan_per_produk DECIMAL(12,2) NOT NULL DEFAULT 0.00,

    PRIMARY KEY (id_transaksi, no_baris),

    KEY fk_detail_persediaan (id_persediaan),

    CONSTRAINT fk_detail_transaksi
        FOREIGN KEY (id_transaksi)
        REFERENCES transaksi (id_transaksi),

    CONSTRAINT fk_detail_persediaan
        FOREIGN KEY (id_persediaan)
        REFERENCES persediaan (id_persediaan),

    CONSTRAINT ck_detail_baris
        CHECK (no_baris > 0),

    CONSTRAINT ck_detail_jumlah
        CHECK (jumlah > 0),

    CONSTRAINT ck_detail_harga
        CHECK (harga_satuan >= 0),

    CONSTRAINT ck_detail_usia
        CHECK (usia_pengguna >= 0),

    CONSTRAINT ck_detail_biaya
        CHECK (biaya_per_produk >= 0),

    CONSTRAINT ck_detail_diskon
        CHECK (
            potongan_per_produk >= 0
            AND potongan_per_produk <= harga_satuan
        )
) ENGINE=InnoDB;

CREATE TABLE transaksi_promo (
    id_transaksi INT NOT NULL,
    id_promo INT NOT NULL,
    nominal_potongan DECIMAL(12,2) NOT NULL,

    PRIMARY KEY (id_transaksi, id_promo),

    CONSTRAINT fk_transaksi_promo_transaksi
        FOREIGN KEY (id_transaksi) REFERENCES transaksi (id_transaksi),

    CONSTRAINT fk_transaksi_promo_promo
        FOREIGN KEY (id_promo) REFERENCES promo (id_promo),

    CONSTRAINT ck_transaksi_promo_potongan
        CHECK (nominal_potongan >= 0)
) ENGINE=InnoDB;
