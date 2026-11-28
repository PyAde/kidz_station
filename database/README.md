# SQL Kidz Station

| Berkas | Fungsi |
| --- | --- |
| [`kidz_station.sql`](../kidz_station.sql) | Membuat database lokal `kidz_station` dan 11 tabel. Skema memuat `pelanggan.no_telepon NOT NULL` dan `uq_pelanggan_telepon`. |
| [`query_laporan_owner.sql`](query_laporan_owner.sql) | Menjalankan lima query laporan owner. Parameter sesi pada awal file mengatur rentang tanggal, lokasi, batas produk, dan periode penjualan. Query hanya membaca data. |

## Urutan menjalankan

1. Untuk instalasi baru, impor `kidz_station.sql` dari root repo. Jika database sudah memiliki tabel, gunakan skema yang terpasang.
2. Untuk hasil contoh, impor data contoh yang diperoleh dari tim. Berkas data contoh belum tersedia di repo.
3. Sesuaikan parameter pada awal `query_laporan_owner.sql`, kemudian jalankan query. Tanpa data yang cocok, hasil laporan kosong.

```bash
mariadb -u root -p < kidz_station.sql
mariadb -u root -p < database/query_laporan_owner.sql
```

Uji [`check_laporan`](../backend/app/checks/dao/check_laporan.py) membandingkan hasil SQL ini dengan service laporan. Lihat [panduan menjalankan proyek](../README.md#menjalankan-proyek-secara-lokal) untuk konfigurasi backend dan perintah cek.
