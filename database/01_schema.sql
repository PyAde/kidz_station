CREATE TABLE rentang_usia (
    id_rentang_usia INT NOT NULL PRIMARY KEY AUTO_INCREMENT,
    usia_awal INT NOT NULL,
    usia_akhir INT DEFAULT NULL,
    batas_akhir_kunci VARCHAR(20) GENERATED ALWAYS AS (COALESCE(CAST(usia_akhir AS CHAR(10)), 'tidak ada')) STORED,
    CONSTRAINT uq_rentang_usia UNIQUE (usia_awal, batas_akhir_kunci),
    CONSTRAINT ck_rentang_awal CHECK (usia_awal >= 0),
    CONSTRAINT ck_rentang_akhir CHECK (
        usia_akhir IS NULL OR usia_akhir >= usia_awal
    )
);


CREATE TABLE produk (
    id_produk INT NOT NULL PRIMARY KEY AUTO_INCREMENT,
    nama_kategori VARCHAR(100) NOT NULL,
    id_rentang_usia INT NOT NULL,
    sku VARCHAR(50) NOT NULL,
    nama_produk VARCHAR(150) NOT NULL,
    merek VARCHAR(100) NOT NULL,
    target_produk VARCHAR(20) NOT NULL DEFAULT 'Uniseks',
    harga_jual DECIMAL(12,2) NOT NULL,
    status_produk VARCHAR(20) NOT NULL DEFAULT 'aktif',
    CONSTRAINT uq_produk_sku UNIQUE (sku),
    CONSTRAINT fk_produk_rentang FOREIGN KEY (id_rentang_usia)
        REFERENCES rentang_usia (id_rentang_usia),
    CONSTRAINT ck_produk_harga CHECK (harga_jual >= 0),
    CONSTRAINT ck_produk_status CHECK (status_produk IN ('aktif', 'ditarik'))
);


CREATE TABLE lokasi (
    id_lokasi INT NOT NULL PRIMARY KEY AUTO_INCREMENT,
    kode_lokasi VARCHAR(20) NOT NULL,
    nama_lokasi VARCHAR(100) NOT NULL,
    jenis_lokasi VARCHAR(10) NOT NULL DEFAULT 'toko',
    alamat_lokasi VARCHAR(255) NOT NULL,
    no_telepon VARCHAR(20) DEFAULT NULL,
    aktif BOOLEAN NOT NULL DEFAULT TRUE,
    penjualan_online BOOLEAN NOT NULL DEFAULT FALSE,
    CONSTRAINT uq_lokasi_kode UNIQUE (kode_lokasi),
    CONSTRAINT ck_lokasi_jenis CHECK (jenis_lokasi IN ('toko', 'gudang')),
    CONSTRAINT ck_lokasi_aktif CHECK (aktif IN (0, 1)),
    CONSTRAINT ck_lokasi_online CHECK (penjualan_online IN (0, 1)),
    CONSTRAINT ck_gudang_online CHECK (
        jenis_lokasi <> 'gudang' OR penjualan_online = FALSE
    )
);


CREATE TABLE persediaan (
    id_persediaan INT NOT NULL PRIMARY KEY AUTO_INCREMENT,
    id_lokasi INT NOT NULL,
    id_produk INT NOT NULL,
    kode_rak VARCHAR(20) NOT NULL,
    stok INT NOT NULL DEFAULT 0,
    stok_cadangan INT NOT NULL DEFAULT 0,
    stok_minimum INT NOT NULL DEFAULT 0,
    biaya_rata_rata DECIMAL(14,4) NOT NULL DEFAULT 0,
    diperbarui_pada TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT uq_persediaan_posisi UNIQUE (id_lokasi, kode_rak, id_produk),
    CONSTRAINT fk_persediaan_lokasi FOREIGN KEY (id_lokasi)
        REFERENCES lokasi (id_lokasi),
    CONSTRAINT fk_persediaan_produk FOREIGN KEY (id_produk)
        REFERENCES produk (id_produk),
    CONSTRAINT ck_persediaan_stok CHECK (stok >= 0),
    CONSTRAINT ck_persediaan_cadangan CHECK (
        stok_cadangan >= 0 AND stok_cadangan <= stok
    ),
    CONSTRAINT ck_persediaan_min CHECK (stok_minimum >= 0),
    CONSTRAINT ck_persediaan_biaya CHECK (biaya_rata_rata >= 0)
);


CREATE TABLE pelanggan (
    id_pelanggan INT NOT NULL PRIMARY KEY AUTO_INCREMENT,
    nomor_member VARCHAR(30) NOT NULL,
    nama_pelanggan VARCHAR(100) NOT NULL,
    no_telepon VARCHAR(20) DEFAULT NULL,
    tanggal_lahir DATE DEFAULT NULL,
    tanggal_daftar DATE NOT NULL,
    status_member VARCHAR(15) NOT NULL DEFAULT 'aktif',
    saldo_poin INT NOT NULL DEFAULT 0,
    CONSTRAINT uq_pelanggan_member UNIQUE (nomor_member),
    CONSTRAINT ck_pelanggan_status CHECK (status_member IN ('aktif', 'nonaktif')),
    CONSTRAINT ck_pelanggan_saldo CHECK (saldo_poin >= 0)
);


CREATE TABLE pegawai (
    id_pegawai INT NOT NULL PRIMARY KEY AUTO_INCREMENT,
    nama_pegawai VARCHAR(100) NOT NULL,
    jabatan VARCHAR(50) NOT NULL,
    status_jabatan BOOLEAN NOT NULL DEFAULT TRUE,
    akun_database VARCHAR(32) COLLATE utf8mb4_bin NOT NULL,
    peran_akses VARCHAR(12) NOT NULL,
    id_lokasi INT DEFAULT NULL,
    CONSTRAINT uq_pegawai_akun UNIQUE (akun_database),
    CONSTRAINT fk_pegawai_lokasi FOREIGN KEY (id_lokasi)
        REFERENCES lokasi (id_lokasi),
    CONSTRAINT ck_pegawai_status CHECK (status_jabatan IN (0, 1)),
    CONSTRAINT ck_pegawai_peran CHECK (peran_akses IN ('owner', 'staff', 'karyawan')),
    CONSTRAINT ck_pegawai_penempatan CHECK (
        (peran_akses = 'owner' AND id_lokasi IS NULL)
        OR (peran_akses IN ('staff', 'karyawan') AND id_lokasi IS NOT NULL)
    ),
    CONSTRAINT ck_pegawai_akun CHECK (
        akun_database <> '' AND akun_database NOT LIKE '%@%'
    )
);


CREATE TABLE penjualan (
    id_penjualan INT NOT NULL PRIMARY KEY AUTO_INCREMENT,
    nomor_transaksi VARCHAR(30) NOT NULL,
    tanggal_penjualan DATETIME NOT NULL,
    id_lokasi INT NOT NULL,
    id_pelanggan INT DEFAULT NULL,
    id_pegawai INT NOT NULL,
    id_difinalisasi_oleh INT DEFAULT NULL,
    asal_transaksi VARCHAR(10) NOT NULL DEFAULT 'toko',
    status_penjualan VARCHAR(15) NOT NULL DEFAULT 'draft',
    poin_ditawarkan BOOLEAN NOT NULL DEFAULT FALSE,
    keputusan_poin VARCHAR(20) NOT NULL DEFAULT 'belum_dipilih',
    dikonfirmasi_pada DATETIME DEFAULT NULL,
    saldo_poin_sebelum INT DEFAULT NULL,
    poin_digunakan INT NOT NULL DEFAULT 0,
    poin_diperoleh INT NOT NULL DEFAULT 0,
    saldo_poin_sesudah INT DEFAULT NULL,
    potongan_poin DECIMAL(12,2) NOT NULL DEFAULT 0,
    tanggal_pembayaran DATETIME DEFAULT NULL,
    metode_pembayaran VARCHAR(20) DEFAULT NULL,
    jumlah_pembayaran DECIMAL(12,2) DEFAULT NULL,
    referensi_pembayaran VARCHAR(100) DEFAULT NULL,
    CONSTRAINT uq_penjualan_nomor UNIQUE (nomor_transaksi),
    CONSTRAINT fk_penjualan_lokasi FOREIGN KEY (id_lokasi)
        REFERENCES lokasi (id_lokasi),
    CONSTRAINT fk_penjualan_pelanggan FOREIGN KEY (id_pelanggan)
        REFERENCES pelanggan (id_pelanggan),
    CONSTRAINT fk_penjualan_pembuat FOREIGN KEY (id_pegawai)
        REFERENCES pegawai (id_pegawai),
    CONSTRAINT fk_penjualan_penyelesai FOREIGN KEY (id_difinalisasi_oleh)
        REFERENCES pegawai (id_pegawai),
    CONSTRAINT ck_penjualan_status CHECK (
        status_penjualan IN ('draft', 'selesai', 'dibatalkan')
    ),
    CONSTRAINT ck_asal_transaksi CHECK (asal_transaksi IN ('toko', 'online')),
    CONSTRAINT ck_penjualan_tawaran CHECK (poin_ditawarkan IN (0, 1)),
    CONSTRAINT ck_penjualan_keputusan CHECK (
        keputusan_poin IN ('belum_dipilih', 'gunakan', 'tidak_gunakan', 'tidak_berlaku')
    ),
    CONSTRAINT ck_penjualan_poin CHECK (
        poin_digunakan >= 0 AND poin_diperoleh >= 0 AND potongan_poin >= 0
    ),
    CONSTRAINT ck_penjualan_saldo CHECK (
        (saldo_poin_sebelum IS NULL OR saldo_poin_sebelum >= 0)
        AND (saldo_poin_sesudah IS NULL OR saldo_poin_sesudah >= 0)
    ),
    CONSTRAINT ck_penjualan_bayar CHECK (
        jumlah_pembayaran IS NULL OR jumlah_pembayaran >= 0
    ),
    CONSTRAINT ck_penjualan_selesai CHECK (
        status_penjualan <> 'selesai'
        OR (
            id_difinalisasi_oleh IS NOT NULL
            AND tanggal_pembayaran IS NOT NULL
            AND metode_pembayaran IS NOT NULL
            AND metode_pembayaran <> ''
            AND jumlah_pembayaran IS NOT NULL
            AND dikonfirmasi_pada IS NOT NULL
            AND keputusan_poin <> 'belum_dipilih'
        )
    )
);


CREATE TABLE detail_penjualan (
    id_penjualan INT NOT NULL,
    no_baris INT NOT NULL,
    id_persediaan INT NOT NULL,
    jumlah INT NOT NULL,
    harga_satuan DECIMAL(12,2) NOT NULL,
    usia_pengguna INT NOT NULL,
    biaya_per_produk DECIMAL(14,4) NOT NULL DEFAULT 0,
    potongan_per_produk DECIMAL(12,2) NOT NULL DEFAULT 0,
    PRIMARY KEY (id_penjualan, no_baris),
    CONSTRAINT fk_detail_penjualan FOREIGN KEY (id_penjualan)
        REFERENCES penjualan (id_penjualan),
    CONSTRAINT fk_detail_persediaan FOREIGN KEY (id_persediaan)
        REFERENCES persediaan (id_persediaan),
    CONSTRAINT ck_detail_baris CHECK (no_baris > 0),
    CONSTRAINT ck_detail_jumlah CHECK (jumlah > 0),
    CONSTRAINT ck_detail_harga CHECK (harga_satuan >= 0),
    CONSTRAINT ck_detail_usia CHECK (usia_pengguna >= 0),
    CONSTRAINT ck_detail_biaya CHECK (biaya_per_produk >= 0),
    CONSTRAINT ck_detail_diskon CHECK (
        potongan_per_produk >= 0 AND potongan_per_produk <= harga_satuan
    )
);
