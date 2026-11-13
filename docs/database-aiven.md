# Menyiapkan koneksi Aiven

Setup ini tidak membuat layanan baru. Gunakan layanan MySQL Aiven yang sudah dimiliki. Kredensial belum ditemukan di folder kerja atau variabel konfigurasi saat pemeriksaan awal, sehingga koneksi dan metadata server belum diuji.

## Informasi yang perlu diisi secara lokal

Pada halaman layanan yang sudah ada di Aiven Console, periksa informasi koneksinya dan sertifikat CA. Jangan kirim password atau connection URI berkredensial ke percakapan.

| Informasi | Arti dan pemakaian |
| --- | --- |
| Host | Alamat server MySQL layanan; bagian host pada `DATABASE_URL`. |
| Port | Nomor port layanan aktual; jangan otomatis memakai 3306. |
| Username | Akun MySQL untuk koneksi; berbeda dari akun portal internal Kidz Station. |
| Password | Rahasia akun database; harus di-percent-encode bila ditempatkan dalam URL dan mengandung karakter khusus. |
| Nama database | Schema yang akan diakses; verifikasi apakah `kidz_station` sudah ada. Jangan menganggap `defaultdb` harus dihapus atau diganti. |
| Sertifikat CA | Sertifikat untuk memverifikasi server TLS; berbeda dari password atau sertifikat privat. |

Sumber resmi: [koneksi MySQL dengan Python](https://aiven.io/docs/products/mysql/howto/connect-with-python) dan [sertifikat TLS Aiven](https://aiven.io/docs/platform/concepts/tls-ssl-certificates).

Dari direktori **`kdz_station`**, salin template hanya jika belum memiliki file lokal:

```bash
cp -n backend/.env.example backend/.env
```

Hasil yang diharapkan: `backend/.env` tersedia untuk diedit secara lokal. Perintah ini tidak menguji atau membuka koneksi. Jangan memuat `.env` dengan `source`: formatnya disiapkan untuk pembaca dotenv/Pydantic Settings, bukan script shell.

## Konvensi konfigurasi

| Variabel | Bentuk dan tujuan |
| --- | --- |
| `DATABASE_URL` | `mysql+pymysql://...` dengan `charset=utf8mb4`; ganti semua placeholder sesuai layanan aktual. |
| `DATABASE_TLS` | `true` untuk Aiven. Implementasi nanti harus memverifikasi sertifikat dan hostname. |
| `AIVEN_CA_CERT` | **Isi PEM**, bukan path file. Gunakan string bertanda kutip ganda dengan `\n` antarbaris, atau PEM multiline dalam tanda kutip ganda. |
| `DB_POOL_SIZE` | `2`, ukuran awal pool koneksi yang direncanakan. |
| `DB_MAX_OVERFLOW` | `0`, tidak menambah koneksi di luar pool. |
| `CORS_ORIGINS` | Array JSON origin frontend lokal: `http://localhost:5173` dan `http://127.0.0.1:5173`. |

Template berisi placeholder, bukan konfigurasi koneksi yang valid. Pembaca konfigurasi, engine, dan session belum ditulis. Pada implementasi nanti, teks PEM diberikan sebagai certificate data pada SSL context dengan verifikasi sertifikat/hostname tetap aktif. Jangan menafsirkan `AIVEN_CA_CERT` sebagai nama file atau menonaktifkan TLS untuk mengatasi error.

Tidak ada rahasia database yang ditempatkan di frontend. Variabel berawalan `VITE_` dapat ikut terkirim ke browser; jangan menggunakannya untuk kredensial database.

## Pemeriksaan read-only setelah kredensial tersedia

Pemeriksaan koneksi dilakukan terpisah setelah file lokal diisi. Gunakan koneksi TLS terverifikasi melalui alat database yang sudah dipakai; jangan menyisipkan password pada argumen terminal atau mencetak URL koneksi. Query berikut dapat dijalankan di SQL editor yang sudah tersambung, **bukan langsung di Bash**:

```sql
SELECT VERSION() AS versi_server, DATABASE() AS database_aktif;

SELECT SCHEMA_NAME
FROM information_schema.SCHEMATA
WHERE SCHEMA_NAME = 'kidz_station';

SELECT TABLE_NAME, ENGINE
FROM information_schema.TABLES
WHERE TABLE_SCHEMA = 'kidz_station'
  AND TABLE_TYPE = 'BASE TABLE'
ORDER BY TABLE_NAME;
```

Hasil yang diharapkan: versi server aktual, schema aktif, serta daftar tabel yang benar-benar ada dan terlihat oleh akun tersebut. Hasil kosong harus dicocokkan dengan hak akses akun; jangan langsung menyimpulkan database tidak ada. Jika tabel lama ditemukan, periksa DDL-nya, misalnya `SHOW CREATE TABLE kidz_station.persediaan;`, tanpa membaca data pelanggan atau password hash.

SQL terbaru mendefinisikan 11 tabel dan menargetkan `kidz_station`. Nama terbaru antara lain `batas_akhir_umur`, `batas_stok_minimum`, status `Dijual`/`Tidak Dijual`, dan lokasi `Toko`/`Gudang`. Cocokkan dengan metadata server sebelum menyatakan skema sudah sesuai.

## Tahap pembuatan tabel belum dilakukan

`kidz_station_final_notion.sql` memuat `CREATE DATABASE`, `USE`, dan `CREATE TABLE`. Menjalankannya akan mengubah struktur server. File itu bukan migrasi tabel lama; `CREATE TABLE` tidak otomatis menambah atau mengganti kolom yang sudah ada.

Setelah metadata diketahui, pelajaran terpisah akan menentukan schema target dan memandu pengguna menjalankan DDL yang disepakati. Setup ini tidak menjalankan DDL, `metadata.create_all()`, seed, `ALTER`, `DROP`, atau perubahan data.
