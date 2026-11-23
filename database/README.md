# Acuan database

Satu file SQL acuan adalah [`../kidz_station_final_notion.sql`](../kidz_station_final_notion.sql), tertanggal 13 November 2026. File asli tetap berada di root agar tidak menggandakan sumber. Folder ini disiapkan untuk dokumentasi database dan migrasi yang kelak disepakati.

SQL tersebut mendefinisikan 11 tabel MySQL dengan InnoDB. Belum ada SQL yang dijalankan selama setup. File ini untuk membuat struktur awal, **bukan memperbarui tabel lama secara otomatis**. Di dalamnya terdapat `CREATE DATABASE IF NOT EXISTS kidz_station`, `USE kidz_station`, dan `CREATE TABLE` tanpa `IF NOT EXISTS`. Menjalankan file dapat membuat database/tabel; tidak dilakukan pada tahap ini.

Sebelum pelajaran pembuatan tabel, periksa layanan Aiven, versi server, schema target, dan tabel lama melalui metadata read-only. Jika tabel sudah ada, cocokkan `SHOW CREATE TABLE` sebelum menentukan langkah berikutnya. Jangan mengimpor file utuh untuk mencoba memperbaiki tabel lama.

Perbedaan dengan acuan lama:

| Bagian | Acuan lama dalam AGENTS.md | SQL terbaru |
| --- | --- | --- |
| Nama file | `kidz_station_revisi_11_tabel.sql` | `kidz_station_final_notion.sql` |
| Schema pada DDL | `kidz_station_revisi_11` | `kidz_station` |
| Generated column rentang usia | `batas_akhir_kunci` | `batas_akhir_umur` |
| Ambang stok | `batas_stok_rendah` | `batas_stok_minimum` |
| Status produk | `dijual`, `tidak_dijual` | `Dijual`, `Tidak Dijual` |
| Jenis lokasi | toko/gudang | `Toko`, `Gudang` |

Nama dan nilai SQL terbaru menjadi acuan implementasi berikutnya. Generated column tidak diisi sebagai input. `pengguna_internal`, tiga peran, penjualan di toko, dan jumlah 11 tabel tetap sama. Isi SQL tidak diubah. Nama database pada layanan Aiven aktual tetap harus diverifikasi; nama pada DDL bukan bukti bahwa schema itu sudah ada.




'pelanggan', 'CREATE TABLE `pelanggan` (\n  `id_pelanggan` int(11) NOT NULL AUTO_INCREMENT,\n  `nomor_member` varchar(30) NOT NULL,\n  `nama_pelanggan` varchar(100) NOT NULL,\n  `no_telepon` varchar(20) NOT NULL,\n  `tanggal_lahir` date DEFAULT NULL,\n  `tanggal_daftar` date NOT NULL,\n  `status_member` varchar(15) NOT NULL DEFAULT \'aktif\',\n  `saldo_poin` int(11) NOT NULL DEFAULT 0,\n  PRIMARY KEY (`id_pelanggan`),\n  UNIQUE KEY `uq_pelanggan_member` (`nomor_member`),\n  UNIQUE KEY `uq_pelanggan_telepon` (`no_telepon`),\n  CONSTRAINT `ck_pelanggan_status` CHECK (`status_member` in (\'aktif\',\'nonaktif\')),\n  CONSTRAINT `ck_pelanggan_saldo` CHECK (`saldo_poin` >= 0)\n) ENGINE=InnoDB AUTO_INCREMENT=6 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci'



