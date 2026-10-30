INSERT INTO rentang_usia (id_rentang_usia, usia_awal, usia_akhir) VALUES (1, 3, 8), (2, 14, NULL);
INSERT INTO produk (id_produk, nama_kategori, id_rentang_usia, sku, nama_produk, merek, harga_jual) VALUES (1, 'Mainan edukasi', 1, 'LATIHAN-001', 'Balok latihan', 'Contoh', 100000.00);
INSERT INTO lokasi (id_lokasi, kode_lokasi, nama_lokasi, jenis_lokasi, alamat_lokasi, penjualan_online) VALUES (1, 'LATIHAN-01', 'Toko latihan', 'toko', 'Alamat latihan', TRUE);
INSERT INTO persediaan (id_persediaan, id_lokasi, id_produk, kode_rak, stok, stok_cadangan, stok_minimum, biaya_rata_rata) VALUES (1, 1, 1, 'A-01', 10, 2, 1, 60000.0000);
INSERT INTO pelanggan (id_pelanggan, nomor_member, nama_pelanggan, tanggal_daftar) VALUES (1, 'LATIHAN-001', 'Pelanggan latihan', '2026-01-01');
INSERT INTO pegawai (id_pegawai, nama_pegawai, jabatan, akun_database, peran_akses, id_lokasi) VALUES (1, 'Pegawai latihan', 'Kasir', 'latihan_kasir', 'karyawan', 1);
