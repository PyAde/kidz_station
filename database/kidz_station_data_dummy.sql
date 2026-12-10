USE kidz_station;

START TRANSACTION;

INSERT INTO rentang_usia (id_rentang_usia, usia_awal, usia_akhir) VALUES
    (1, 0, 2),
    (2, 3, 5),
    (3, 6, 8),
    (4, 9, 12),
    (5, 13, NULL);

-- id 1, 2, 3, 5: gerai Kidz Station asli (alamat dari Google Maps, 24 November 2026).
-- id 4, 6, 7, 8: lokasi contoh dengan alamat dummy.
-- Nama toko harus sama persis dengan frontend/src/data/koordinatToko.js agar
-- penanda peta muncul.
INSERT INTO lokasi
    (id_lokasi, kode_lokasi, nama_lokasi, jenis_lokasi, alamat_lokasi, no_telepon, aktif)
VALUES
    (1, 'TK01', 'Kidz Station Level 21 Mall',    'Toko',   'Level 21 Mall GF, Jl. Teuku Umar No. 1, Dauh Puri Klod, Denpasar Barat, Kota Denpasar, Bali', '0361-3352099', 1),
    (2, 'TK02', 'Kidz Station Mal Bali Galeria', 'Toko',   'Mal Bali Galeria Blok B Lt. 2 Unit 3, Jl. By Pass Ngurah Rai, Kuta, Kabupaten Badung, Bali',  '0361-767003',  1),
    (3, 'TK03', 'Kidz Station Sanur',            'Toko',   'Jl. Danau Tamblingan No. 27, Sanur, Denpasar Selatan, Kota Denpasar, Bali',                   NULL,           0),
    (4, 'GD01', 'Gudang Pusat Denpasar',         'Gudang', 'Jl. Contoh Dummy No. 4, Denpasar',                                                           '0361-000004',  1),
    (5, 'TK04', 'Kidz Station Beachwalk',        'Toko',   'Beachwalk Shopping Center Lt. 3, Jl. Pantai Kuta, Kuta, Kabupaten Badung, Bali',             '0361-8464968', 1),
    (6, 'TK05', 'Kidz Station Singaraja',        'Toko',   'Jl. Contoh Dummy No. 1, Singaraja',                                                          '0362-000001',  1),
    (7, 'TK06', 'Kidz Station Tabanan',          'Toko',   'Jl. Contoh Dummy No. 5, Tabanan',                                                            '0361-000005',  1),
    (8, 'TK07', 'Kidz Station Gianyar',          'Toko',   'Jl. Contoh Dummy No. 3, Gianyar',                                                            NULL,           0);

INSERT INTO metode_pembayaran (id_metode_pembayaran, nama_metode) VALUES
    (1, 'Tunai'),
    (2, 'QRIS'),
    (3, 'Kartu Debit'),
    (4, 'Kartu Kredit'),
    (5, 'Transfer Bank');

INSERT INTO promo (id_promo, nama_promo, jenis_diskon, nilai_diskon) VALUES
    (1, 'Diskon Akhir Tahun 10%',  'persen',  10.00),
    (2, 'Potongan Member 5000',    'nominal', 5000.00),
    (3, 'Promo Model Kit 15%',     'persen',  15.00),
    (4, 'Potongan Belanja 20000',  'nominal', 20000.00),
    (5, 'Diskon Mainan Edukasi 5%','persen',  5.00);

INSERT INTO pelanggan
    (id_pelanggan, nomor_member, nama_pelanggan, no_telepon,
     tanggal_lahir, tanggal_daftar, status_member, saldo_poin)
VALUES
    (1, 'M-0001', 'Agus Santoso',      '081200000001', '1990-03-14', '2026-01-05', 'aktif',    128),
    (2, 'M-0002', 'Budi Hartono',      '081200000002', '1988-07-21', '2026-02-10', 'aktif',    28),
    (3, 'M-0003', 'Citra Lestari',     '081200000003', NULL,         '2026-04-18', 'aktif',    75),
    (4, 'M-0004', 'Dewi Anggraini',    '081200000004', '1995-11-02', '2026-06-30', 'aktif',    20),
    (5, 'M-0005', 'Eko Prasetyo',      '081200000005', '1985-01-09', '2025-12-01', 'nonaktif', 0);

INSERT INTO produk
    (id_produk, nama_kategori, id_rentang_usia, sku, nama_produk, merek, harga_jual, status_produk)
VALUES
    (1, 'Puzzle',        2, 'PZ-001', 'Puzzle Hewan Kayu 24 Keping',     'EduToys',   45000.00,  'Dijual'),
    (2, 'Model Kit',     5, 'GP-078', 'Gunpla RX-78-2 High Grade',       'Bandai',    350000.00, 'Dijual'),
    (3, 'Action Figure', 4, 'AF-021', 'Figur Megazord Deluxe',           'ToyForce',  150000.00, 'Dijual'),
    (4, 'Diecast',       4, 'DC-034', 'Diecast Nissan Skyline R34 1:64', 'MiniRacer', 65000.00,  'Dijual'),
    (5, 'Boneka',        1, 'BN-005', 'Boneka Kain Beruang',             'SoftKids',  85000.00,  'Tidak Dijual');

INSERT INTO pengguna_internal
    (id_pengguna, nama_lengkap, jabatan, status_jabatan,
     nama_login, password_hash, peran_akses, id_lokasi)
VALUES
    (1, 'Fajar Nugroho',            'Pemilik',          1, 'fajar.owner',  'DUMMY_BELUM_ADA_HASH', 'owner',    NULL),
    (2, 'Gita Permata',             'Kasir',            1, 'gita.tk01',    'DUMMY_BELUM_ADA_HASH', 'karyawan', 1),
    (3, 'Hadi Saputra',             'Staf Persediaan',  1, 'hadi.tk01',    'DUMMY_BELUM_ADA_HASH', 'staff',    1),
    (4, 'Indah Puspita',            'Kasir',            1, 'indah.tk02',   'DUMMY_BELUM_ADA_HASH', 'karyawan', 2),
    (5, 'Joko Susilo',              'Staf Gudang',      1, 'joko.gd01',    'DUMMY_BELUM_ADA_HASH', 'staff',    4);

INSERT INTO persediaan
    (id_persediaan, id_lokasi, id_produk, kode_rak, stok_total, stok_disisihkan,
     batas_stok_minimum, biaya_rata_rata, diperbarui_oleh)
VALUES
    (1, 1, 1, 'R-A1', 12, 0, 3, 30000.0000,  3),
    (2, 1, 2, 'R-B2', 4,  1, 2, 260000.0000, 3),
    (3, 1, 3, 'R-C1', 7,  0, 2, 95000.0000,  3),
    (4, 2, 4, 'R-01', 3,  0, 3, 40000.0000,  4),
    (5, 4, 5, 'G-01', 50, 5, 10, 55000.0000, 5);

INSERT INTO transaksi
    (id_transaksi, nomor_nota, tanggal_transaksi, id_lokasi, id_pelanggan, status_transaksi,
     created_by, created_at, updated_by, updated_at, deleted_by, deleted_at,
     poin_ditawarkan, status_penggunaan_poin, dikonfirmasi_pada,
     saldo_poin_sebelum, poin_digunakan, poin_diperoleh, saldo_poin_sesudah, potongan_poin,
     id_metode_pembayaran, tanggal_pembayaran, jumlah_pembayaran, referensi_pembayaran)
VALUES
    (1, 'TK01-20261110-0001', '2026-11-10 10:15:00', 1, 1, 'selesai',
     2, '2026-11-10 10:15:00', NULL, NULL, NULL, NULL,
     1, 'tidak_gunakan', '2026-11-10 10:20:00',
     120, 0, 8, 128, 0.00,
     1, '2026-11-10 10:21:00', 81000.00, NULL),

    (2, 'TK01-20261112-0001', '2026-11-12 14:02:00', 1, 2, 'selesai',
     2, '2026-11-12 14:02:00', 2, '2026-11-12 14:10:00', NULL, NULL,
     1, 'gunakan', '2026-11-12 14:09:00',
     50, 50, 28, 28, 5000.00,
     2, '2026-11-12 14:10:00', 287500.00, 'QRIS-DUMMY-0001'),

    (3, 'TK02-20261114-0001', '2026-11-14 16:45:00', 2, NULL, 'selesai',
     4, '2026-11-14 16:45:00', NULL, NULL, NULL, NULL,
     0, 'tidak_berlaku', '2026-11-14 16:48:00',
     NULL, 0, 0, NULL, 0.00,
     3, '2026-11-14 16:49:00', 130000.00, 'EDC-DUMMY-0001'),

    (4, 'TK01-20261117-0001', '2026-11-17 09:30:00', 1, 3, 'draft',
     2, '2026-11-17 09:30:00', NULL, NULL, NULL, NULL,
     0, 'belum_dipilih', NULL,
     NULL, 0, 0, NULL, 0.00,
     NULL, NULL, NULL, NULL),

    (5, 'TK02-20261115-0001', '2026-11-15 11:05:00', 2, 4, 'dibatalkan',
     4, '2026-11-15 11:05:00', 4, '2026-11-15 11:12:00', NULL, NULL,
     0, 'belum_dipilih', NULL,
     NULL, 0, 0, NULL, 0.00,
     NULL, NULL, NULL, NULL);

INSERT INTO detail_transaksi
    (id_transaksi, no_baris, id_persediaan, jumlah, harga_satuan,
     usia_pengguna, biaya_per_produk, potongan_per_produk)
VALUES
    (1, 1, 1, 2, 45000.00,  4,  30000.0000,  0.00),
    (2, 1, 2, 1, 350000.00, 14, 260000.0000, 0.00),
    (3, 1, 4, 2, 65000.00,  8,  40000.0000,  0.00),
    (4, 1, 3, 1, 150000.00, 11, 95000.0000,  0.00),
    (5, 1, 4, 1, 65000.00,  9,  40000.0000,  0.00);

INSERT INTO transaksi_promo (id_transaksi, id_promo, nominal_potongan) VALUES
    (1, 1, 9000.00),
    (2, 3, 52500.00),
    (2, 2, 5000.00),
    (4, 5, 7500.00),
    (5, 2, 5000.00);

COMMIT;