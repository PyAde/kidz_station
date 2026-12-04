# SQL Kidz Station

| Berkas | Fungsi |
| --- | --- |
| [`kidz_station.sql`](kidz_station.sql) | Membuat database lokal `kidz_station` dan 11 tabel. Skema memuat `pelanggan.no_telepon NOT NULL` dan `uq_pelanggan_telepon`. |
| [`kidz_station_data_dummy.sql`](kidz_station_data_dummy.sql) | Mengisi data contoh fiktif ke 11 tabel dalam satu transaksi. Jalankan pada tabel yang masih kosong karena memakai id tetap. |
| [`query_laporan_owner.sql`](query_laporan_owner.sql) | Menjalankan lima query laporan owner. Parameter sesi pada awal file mengatur rentang tanggal, lokasi, batas produk, dan periode penjualan. Query hanya membaca data. |

## Urutan menjalankan

1. Untuk instalasi baru, impor `database/kidz_station.sql`. Jika database sudah memiliki tabel, gunakan skema yang terpasang.
2. Untuk hasil contoh, impor `database/kidz_station_data_dummy.sql`.
3. Sesuaikan parameter pada awal `query_laporan_owner.sql`, kemudian jalankan query. Tanpa data yang cocok, hasil laporan kosong.

```bash
mariadb -u root -p < database/kidz_station.sql
mariadb -u root -p < database/kidz_station_data_dummy.sql
mariadb -u root -p < database/query_laporan_owner.sql
```

Uji [`check_laporan`](../backend/app/checks/dao/check_laporan.py) membandingkan hasil SQL ini dengan service laporan. Lihat [panduan menjalankan proyek](../README.md#instalasi) untuk konfigurasi backend dan perintah cek.
