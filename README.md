# Kidz Station

Proyek akhir mata kuliah Basis Data: sistem informasi toko mainan **Kidz Station**.

- **Website publik**: katalog produk dan cek ketersediaan stok per toko, tanpa login pelanggan.
- **Portal internal**: login untuk tiga peran, yaitu Owner (`owner`), Pegawai toko (`karyawan`), dan Staf persediaan (`staff`).
- Penjualan dilakukan langsung di toko fisik. Tidak ada keranjang, checkout, atau pembayaran online.

| Bagian | Teknologi |
| --- | --- |
| Database | MariaDB lokal yang kompatibel dengan MySQL, database `kidz_station`, engine InnoDB |
| Backend | Python, FastAPI, SQLAlchemy 2 (sinkron), PyMySQL, Pydantic Settings |
| Frontend | React (JavaScript) + Vite |

---

## Menjalankan proyek secara lokal

### 1. Prasyarat

- Python **3.14** dengan modul `venv`. Lingkungan backend yang diperiksa dibuat dengan Python 3.14.9.
- Node.js **22.12.0 atau lebih baru** dan npm **10 atau lebih baru**, sesuai `frontend/package.json`. Jika memakai nvm, jalankan `nvm install` dan `nvm use` dari `frontend/` untuk memakai versi **26.13.0** yang tercatat di `frontend/.nvmrc`.
- MariaDB Server dan klien `mariadb`. Jalankan server lokal sebelum mengimpor skema. Versi yang tercatat pada database pengembangan proyek adalah MariaDB 13.0.2.

Jalankan perintah berikut dari root hasil clone, kecuali jika langkahnya menyebutkan folder lain. Contoh perintah memakai Bash.

### 2. Buat database dan muat data contoh

Gunakan [`kidz_station.sql`](kidz_station.sql) di root untuk membuat database `kidz_station` dan 11 tabel. Skema sudah memuat revisi telepon member. Jalankan sekali pada instalasi yang belum memiliki tabel tersebut dengan akun MariaDB yang memiliki izin membuat skema. Contoh query laporan owner tersedia di [folder database](database/README.md).

```bash
mariadb -u root -p < kidz_station.sql
```

Jika akun administrator lokal menggunakan autentikasi socket, gunakan `sudo mariadb < kidz_station.sql`.

Setelah skema dibuat, impor data contoh tim ke `kidz_station`. Berkas `kidz_station_data_dummy.sql` disebut dalam riwayat proyek dan perlu diperoleh dari tim. Ganti jalur pada contoh berikut dengan lokasi berkas yang diterima.

```bash
mariadb -u root -p kidz_station < /path/ke/kidz_station_data_dummy.sql
```

Database yang baru dibuat tanpa data contoh menghasilkan katalog kosong dan belum memiliki akun uji. Siapkan juga akun **MariaDB** untuk backend dengan akses baca dan tulis ke database `kidz_station`.

### 3. Siapkan backend dan jalankan FastAPI

Dari root repo, buat lingkungan virtual dan salin template konfigurasi.

```bash
python3.14 -m venv backend/.venv
source backend/.venv/bin/activate
python -m pip install -r backend/requirements.txt
cp backend/.env.example backend/.env
```

Isi `DB_HOST` (umumnya `127.0.0.1`), `DB_PORT` (umumnya `3306`), `DB_USER`, `DB_PASSWORD`, dan `DB_NAME=kidz_station` di `backend/.env`. Untuk MariaDB lokal tanpa TLS, gunakan `DB_TLS=false`. `DB_USER` dan `DB_PASSWORD` adalah kredensial server MariaDB.

Buat nilai acak untuk `SECRET_KEY` di terminal lokal, lalu salin hasilnya ke `backend/.env`. Kunci ini dipakai untuk menandatangani token login dan harus memiliki minimal 32 karakter. Simpan `backend/.env` secara lokal.

```bash
python -c 'import secrets; print(secrets.token_hex(32))'
```

Dari **root repo**, dengan venv aktif, jalankan:

```bash
python -m uvicorn app.main:app --app-dir backend --reload --host 127.0.0.1 --port 8000
```

`--app-dir backend` membuat paket `app` dapat diimpor dari root. Jika terminal sudah berada di `backend/`, perintah yang dipakai selama pengembangan adalah `python -m uvicorn app.main:app --reload`. Aplikasi menemukan `backend/.env` dari lokasi berkas konfigurasi pada kedua cara tersebut.

Buka [Swagger UI](http://127.0.0.1:8000/docs) untuk mencoba API atau [OpenAPI JSON](http://127.0.0.1:8000/openapi.json) untuk melihat endpoint yang terdaftar.

### 4. Beri password pada akun uji

Setelah mengimpor data contoh, buka terminal dari **root repo** dan jalankan:

```bash
cd backend
source .venv/bin/activate
python -m app.scripts.atur_password fajar.owner --simpan
```

Ganti `fajar.owner` dengan nama login akun dummy lain sesuai kebutuhan. Masukkan password minimal delapan karakter dan konfirmasinya pada prompt tersembunyi. `--simpan` menyimpan hash. Jika opsi tersebut dihilangkan, skrip menguji pengaturan lalu melakukan rollback. Skrip memerlukan akun yang sudah ada di tabel `pengguna_internal`.

### 5. Jalankan frontend

Biarkan backend berjalan. Buka terminal lain dari **root repo**.

```bash
cd frontend
npm install
npm run dev
```

Buka [website Kidz Station](http://127.0.0.1:5173/) atau [login internal](http://127.0.0.1:5173/#/internal/login). Saat pengembangan, Vite meneruskan request `/api` ke `http://127.0.0.1:8000`.

### 6. Jalankan skrip cek

Jalankan perintah di bawah dari **`backend/`** dengan `source .venv/bin/activate`. Pemeriksaan yang membaca MariaDB memakai konfigurasi database dari langkah 3. Untuk skrip DAO, schema, service, dan API yang memeriksa hasil tertentu, siapkan data contoh tim.

**Core** · tanpa prompt password. `check_database` memeriksa koneksi dan jumlah tabel. `check_keamanan` dan `check_token` tidak membuka koneksi database, tetapi `check_token` memerlukan konfigurasi `SECRET_KEY`.

```bash
python -m app.checks.core.check_database
python -m app.checks.core.check_keamanan
python -m app.checks.core.check_token
```

**Model ORM** · hanya membaca database dan tidak meminta password akun aplikasi.

```bash
python -m app.checks.models.check_models
python -m app.checks.models.check_rentang_usia
python -m app.checks.models.check_metode_pembayaran
python -m app.checks.models.check_produk
python -m app.checks.models.check_promo
python -m app.checks.models.check_pelanggan
python -m app.checks.models.check_pengguna_internal
python -m app.checks.models.check_transaksi
python -m app.checks.models.check_detail_transaksi
python -m app.checks.models.check_transaksi_promo
```

**DAO** · mode bawaan hanya membaca; tanpa prompt password.

```bash
python -m app.checks.dao.check_lokasi_dao
python -m app.checks.dao.check_laporan
python -m app.checks.dao.check_metode_promo_dao
python -m app.checks.dao.check_pelanggan_dao
python -m app.checks.dao.check_pengguna_internal_dao
python -m app.checks.dao.check_persediaan_dao
python -m app.checks.dao.check_produk_dao
python -m app.checks.dao.check_produk_persediaan_staff
python -m app.checks.dao.check_rentang_usia_dao
python -m app.checks.dao.check_transaksi_dao
```

**Schema** · tanpa prompt password.

```bash
python -m app.checks.schemas.check_schema_katalog
python -m app.checks.schemas.check_schema_member
```

**Service** · tanpa prompt password. `check_auth` secara bawaan hanya membaca. `check_member`, `check_staff_service`, dan `check_kasir_service` menguji perubahan lalu melakukan rollback.

```bash
python -m app.checks.services.check_auth
python -m app.checks.services.check_kasir_service
python -m app.checks.services.check_member
python -m app.checks.services.check_staff_service
```

Untuk menguji penulisan DAO member, tambahkan `--uji-tambah` pada `check_pelanggan_dao`. Untuk menguji login dengan hash sementara, tambahkan `--uji-login` pada `check_auth`. Keduanya melakukan rollback. Pada MariaDB, percobaan INSERT yang di-rollback masih dapat memajukan `AUTO_INCREMENT`.

**API** · memakai FastAPI TestClient, jadi Uvicorn tidak perlu berjalan. Keempat skrip memerlukan `SECRET_KEY` dan meminta password akun uji secara tersembunyi. Cek laporan hanya membaca. Cek member, staff, dan kasir melakukan rollback atas perubahan.

```bash
python -m app.checks.api.check_api_kasir
python -m app.checks.api.check_api_laporan
python -m app.checks.api.check_api_member
python -m app.checks.api.check_api_staff
```

Siapkan akun sesuai cek yang dijalankan.

| Cek API | Akun dummy |
| --- | --- |
| Member | `hadi.tk01`, `gita.tk01` |
| Staff | `hadi.tk01`, `gita.tk01`, `fajar.owner`, `joko.gd01` |
| Laporan | `hadi.tk01`, `gita.tk01`, `fajar.owner` |
| Kasir | `hadi.tk01`, `gita.tk01`, `fajar.owner`, `indah.tk02` |

### 7. Endpoint yang terdaftar

| Fitur | Endpoint | Akses |
| --- | --- | --- |
| Katalog | `GET /api/publik/produk`, `GET /api/publik/produk/{id_produk}`, `GET /api/publik/lokasi`, `GET /api/publik/rentang-usia` | Publik |
| Auth | `POST /api/auth/login`, `GET /api/auth/saya` | Token diperlukan untuk `/saya` |
| Member | `GET /api/internal/member`, `GET /api/internal/member/cari`, `POST /api/internal/member` | Karyawan dan owner |
| Produk | `GET/POST /api/internal/produk`, `PATCH/DELETE /api/internal/produk/{id_produk}` | Staff dan owner, dengan DELETE khusus owner |
| Persediaan | `GET/POST /api/internal/persediaan`, `PATCH /api/internal/persediaan/{id_persediaan}` | Staff pada lokasi penempatannya, owner di semua lokasi |
| Laporan | `GET /api/internal/laporan/` dengan akhiran `produk-terlaris`, `penjualan`, `kategori`, `stok-menipis`, atau `pegawai` | Owner |
| Data kasir | `GET /api/internal/kasir/produk`, `GET /api/internal/promo`, `GET /api/internal/metode-pembayaran` | Karyawan dan owner. Owner memilih lokasi untuk produk. |
| Nota kasir | `POST /api/internal/transaksi`, `GET/PATCH /api/internal/transaksi/{id}`, serta aksi baris, promo, finalisasi, dan pembatalan | Karyawan di lokasi penempatannya. Owner boleh membaca semua nota. |

Lihat bentuk request, respons, dan status implementasi di [Kontrak API](docs/KONTRAK_API.md).

---

## Struktur database

Sumber acuan adalah [`kidz_station.sql`](kidz_station.sql), revisi 22 November 2026.

Revisi ini menjadikan `pelanggan.no_telepon` wajib (NOT NULL) dan unik (`uq_pelanggan_telepon`) supaya kasir dapat mencari member lewat nomor telepon.

| Ringkasan | Jumlah |
| --- | --- |
| Tabel | 11 |
| Kolom | 87 |
| Foreign key | 15 |
| CHECK constraint | 34 |
| UNIQUE (di luar PK) | 9 |

### Daftar tabel

| No | Tabel | Primary key | Fungsi |
| --- | --- | --- | --- |
| 1 | `rentang_usia` | `id_rentang_usia` | Rentang usia sasaran produk |
| 2 | `lokasi` | `id_lokasi` | Toko dan gudang |
| 3 | `produk` | `id_produk` | Data master produk mainan |
| 4 | `pelanggan` | `id_pelanggan` | Data member toko |
| 5 | `pengguna_internal` | `id_pengguna` | Akun login Owner, Pegawai toko, dan Staf persediaan |
| 6 | `persediaan` | `id_persediaan` | Stok produk per lokasi dan rak |
| 7 | `promo` | `id_promo` | Daftar promo/diskon |
| 8 | `metode_pembayaran` | `id_metode_pembayaran` | Daftar metode pembayaran |
| 9 | `transaksi` | `id_transaksi` | Nota penjualan di toko |
| 10 | `detail_transaksi` | `(id_transaksi, no_baris)` | Baris barang dalam satu nota |
| 11 | `transaksi_promo` | `(id_transaksi, id_promo)` | Penghubung transaksi dan promo, beserta nominal potongannya |

### Gambar rancangan

Tiga gambar berikut berasal dari Laporan I. Masing-masing menunjukkan tingkat rancangan yang berbeda.

**ERD Chen (konseptual).** Entitas, relasi, dan kardinalitas, tanpa detail tabel.

![ERD Chen Kidz Station](docs/gambar/erd_chen.png)

**Diagram logis.** Tabel hasil normalisasi beserta PK, FK, UQ, dan kardinalitas antartabel.

![Diagram logis basis data Kidz Station](docs/gambar/diagram_logis.png)

> Diagram logis ini belum mengikuti revisi terbaru: kolom persediaan masih tertulis `batas_stok_rendah` (yang berlaku `batas_stok_minimum`), dan `pelanggan.no_telepon` belum ditandai UQ. Acuan yang berlaku adalah tabel di bawah dan SQL acuan.

**Diagram struktur fisik.** Tipe data, NOT NULL, dan 15 relasi foreign key, termasuk revisi telepon member 22 November 2026. Gambar dibuat di dbdiagram.io dari kode `kidz_station_dbdiagram.dbml`. File `.dbml` itu belum disimpan di repo.

![Diagram struktur fisik basis data Kidz Station](docs/gambar/diagram_fisik.png)

---

## Detail setiap tabel

Keterangan kolom **Null**: `Ya` berarti kolom boleh kosong (NULL).

### 1. `rentang_usia`

Rentang usia sasaran produk. Contohnya 3–5 tahun, atau 14 tahun ke atas tanpa batas akhir.

| Kolom | Tipe | Null | Default | Keterangan |
| --- | --- | --- | --- | --- |
| `id_rentang_usia` | INT | Tidak | AUTO_INCREMENT | PK |
| `usia_awal` | INT | Tidak | – | `>= 0` |
| `usia_akhir` | INT | Ya | NULL | NULL berarti tanpa batas akhir; jika diisi `>= usia_awal` |
| `batas_akhir_umur` | VARCHAR(20) | – | – | Generated column (STORED): `COALESCE(CAST(usia_akhir AS CHAR(10)), 'tidak ada')`. Diisi oleh database, bukan input |

- UNIQUE `uq_rentang_usia (usia_awal, batas_akhir_umur)`. Kunci unik memakai `batas_akhir_umur`, bukan `usia_akhir`, agar dua rentang tanpa batas akhir dengan usia awal sama tetap dianggap duplikat (NULL tidak dibandingkan sebagai nilai sama oleh UNIQUE).

### 2. `lokasi`

Toko dan gudang Kidz Station.

| Kolom | Tipe | Null | Default | Keterangan |
| --- | --- | --- | --- | --- |
| `id_lokasi` | INT | Tidak | AUTO_INCREMENT | PK |
| `kode_lokasi` | VARCHAR(20) | Tidak | – | UNIQUE |
| `nama_lokasi` | VARCHAR(100) | Tidak | – | |
| `jenis_lokasi` | VARCHAR(10) | Tidak | `'Toko'` | `'Toko'` atau `'Gudang'` |
| `alamat_lokasi` | VARCHAR(255) | Tidak | – | |
| `no_telepon` | VARCHAR(20) | Ya | NULL | |
| `aktif` | TINYINT | Tidak | `1` | `0` atau `1` |

### 3. `produk`

Data master produk mainan. Kategori disimpan sebagai atribut, bukan tabel terpisah.

| Kolom | Tipe | Null | Default | Keterangan |
| --- | --- | --- | --- | --- |
| `id_produk` | INT | Tidak | AUTO_INCREMENT | PK |
| `nama_kategori` | VARCHAR(100) | Tidak | – | |
| `id_rentang_usia` | INT | Tidak | – | FK → `rentang_usia.id_rentang_usia` |
| `sku` | VARCHAR(50) | Tidak | – | UNIQUE |
| `nama_produk` | VARCHAR(150) | Tidak | – | |
| `merek` | VARCHAR(100) | Tidak | – | |
| `jenis_kelamin_sasaran` | VARCHAR(20) | Tidak | `'Semua'` | |
| `harga_jual` | DECIMAL(12,2) | Tidak | – | `>= 0` |
| `status_produk` | VARCHAR(20) | Tidak | `'Dijual'` | `'Dijual'` atau `'Tidak Dijual'` |

### 4. `pelanggan`

Data member toko. Pelanggan tidak memiliki akun login di website. Pembeli nonmember tidak perlu dicatat di tabel ini. Kasir dapat mencari member lewat nomor telepon atau nomor member, karena member bisa lupa nomor membernya.

| Kolom | Tipe | Null | Default | Keterangan |
| --- | --- | --- | --- | --- |
| `id_pelanggan` | INT | Tidak | AUTO_INCREMENT | PK |
| `nomor_member` | VARCHAR(30) | Tidak | – | UNIQUE |
| `nama_pelanggan` | VARCHAR(100) | Tidak | – | |
| `no_telepon` | VARCHAR(20) | Tidak | – | UNIQUE; angka saja diawali `08`, misalnya `081234567890` |
| `tanggal_lahir` | DATE | Ya | NULL | |
| `tanggal_daftar` | DATE | Tidak | – | |
| `status_member` | VARCHAR(15) | Tidak | `'aktif'` | `'aktif'` atau `'nonaktif'` |
| `saldo_poin` | INT | Tidak | `0` | `>= 0` |

- Format `no_telepon` dijaga di aplikasi. Service member memakai `normalisasi_telepon` di `backend/app/core/telepon.py` sebelum menyimpan atau mencari nomor. Masukan seperti `0812-3456-7890` atau `+62 812 3456 7890` dirapikan menjadi `081234567890`.

### 5. `pengguna_internal`

Akun portal internal.

| Kolom | Tipe | Null | Default | Keterangan |
| --- | --- | --- | --- | --- |
| `id_pengguna` | INT | Tidak | AUTO_INCREMENT | PK |
| `nama_lengkap` | VARCHAR(100) | Tidak | – | Nama orang |
| `jabatan` | VARCHAR(50) | Tidak | – | Jabatan kerja, berbeda dari peran akses |
| `status_jabatan` | TINYINT | Tidak | `1` | `0` (tidak aktif) atau `1` (aktif) |
| `nama_login` | VARCHAR(50) | Tidak | – | UNIQUE; tidak boleh kosong setelah TRIM |
| `password_hash` | VARCHAR(255) | Tidak | – | Hash password, bukan password asli |
| `peran_akses` | VARCHAR(12) | Tidak | – | `'owner'`, `'staff'`, atau `'karyawan'` |
| `id_lokasi` | INT | Ya | NULL | FK → `lokasi.id_lokasi` |

- CHECK penempatan: `owner` wajib `id_lokasi = NULL`, sedangkan `staff` dan `karyawan` wajib memiliki `id_lokasi`.

### 6. `persediaan`

Stok satu produk pada satu lokasi dan satu rak.

| Kolom | Tipe | Null | Default | Keterangan |
| --- | --- | --- | --- | --- |
| `id_persediaan` | INT | Tidak | AUTO_INCREMENT | PK |
| `id_lokasi` | INT | Tidak | – | FK → `lokasi.id_lokasi` |
| `id_produk` | INT | Tidak | – | FK → `produk.id_produk` |
| `kode_rak` | VARCHAR(20) | Tidak | – | |
| `stok_total` | INT | Tidak | `0` | `>= 0` |
| `stok_disisihkan` | INT | Tidak | `0` | `0 <= stok_disisihkan <= stok_total` |
| `batas_stok_minimum` | INT | Tidak | `0` | `>= 0`; ambang peringatan stok menipis |
| `biaya_rata_rata` | DECIMAL(14,4) | Tidak | `0.0000` | `>= 0` |
| `diperbarui_oleh` | INT | Tidak | – | FK → `pengguna_internal.id_pengguna` |
| `diperbarui_pada` | TIMESTAMP | Tidak | `CURRENT_TIMESTAMP` | `ON UPDATE CURRENT_TIMESTAMP` |

- UNIQUE `uq_persediaan_posisi (id_lokasi, kode_rak, id_produk)`.
- Stok tersedia = `stok_total - stok_disisihkan`. Contoh: total 20, disisihkan 3, maka tersedia 17.

### 7. `promo`

| Kolom | Tipe | Null | Default | Keterangan |
| --- | --- | --- | --- | --- |
| `id_promo` | INT | Tidak | AUTO_INCREMENT | PK |
| `nama_promo` | VARCHAR(100) | Tidak | – | |
| `jenis_diskon` | VARCHAR(20) | Tidak | – | `'persen'` atau `'nominal'` |
| `nilai_diskon` | DECIMAL(12,2) | Tidak | – | `> 0`; jika `persen` maksimal `100` |

### 8. `metode_pembayaran`

| Kolom | Tipe | Null | Default | Keterangan |
| --- | --- | --- | --- | --- |
| `id_metode_pembayaran` | INT | Tidak | AUTO_INCREMENT | PK |
| `nama_metode` | VARCHAR(30) | Tidak | – | UNIQUE |

### 9. `transaksi`

Nota penjualan di toko, termasuk audit, poin member, dan pembayaran.

| Kolom | Tipe | Null | Default | Keterangan |
| --- | --- | --- | --- | --- |
| `id_transaksi` | INT | Tidak | AUTO_INCREMENT | PK |
| `nomor_nota` | VARCHAR(30) | Tidak | – | UNIQUE |
| `tanggal_transaksi` | DATETIME | Tidak | `CURRENT_TIMESTAMP` | |
| `id_lokasi` | INT | Tidak | – | FK → `lokasi.id_lokasi` |
| `id_pelanggan` | INT | Ya | NULL | FK → `pelanggan.id_pelanggan`; NULL untuk nonmember |
| `status_transaksi` | VARCHAR(15) | Tidak | `'draft'` | `'draft'`, `'selesai'`, atau `'dibatalkan'` |
| `created_by` | INT | Tidak | – | FK → `pengguna_internal.id_pengguna` (pembuat) |
| `created_at` | DATETIME | Tidak | `CURRENT_TIMESTAMP` | |
| `updated_by` | INT | Ya | NULL | FK → `pengguna_internal.id_pengguna` (pengubah terakhir) |
| `updated_at` | DATETIME | Ya | NULL | Diisi berpasangan dengan `updated_by` |
| `deleted_by` | INT | Ya | NULL | FK → `pengguna_internal.id_pengguna` (penghapus logis) |
| `deleted_at` | DATETIME | Ya | NULL | Diisi berpasangan dengan `deleted_by` |
| `poin_ditawarkan` | TINYINT | Tidak | `0` | `0` atau `1` |
| `status_penggunaan_poin` | VARCHAR(20) | Tidak | `'belum_dipilih'` | `'belum_dipilih'`, `'gunakan'`, `'tidak_gunakan'`, `'tidak_berlaku'` |
| `dikonfirmasi_pada` | DATETIME | Ya | NULL | |
| `saldo_poin_sebelum` | INT | Ya | NULL | `>= 0` jika diisi |
| `poin_digunakan` | INT | Tidak | `0` | `>= 0` |
| `poin_diperoleh` | INT | Tidak | `0` | `>= 0` |
| `saldo_poin_sesudah` | INT | Ya | NULL | `>= 0` jika diisi |
| `potongan_poin` | DECIMAL(12,2) | Tidak | `0.00` | `>= 0` |
| `id_metode_pembayaran` | INT | Ya | NULL | FK → `metode_pembayaran.id_metode_pembayaran` |
| `tanggal_pembayaran` | DATETIME | Ya | NULL | |
| `jumlah_pembayaran` | DECIMAL(12,2) | Ya | NULL | `>= 0` jika diisi |
| `referensi_pembayaran` | VARCHAR(100) | Ya | NULL | |

- CHECK `ck_transaksi_selesai`: transaksi berstatus `selesai` wajib memiliki metode pembayaran, tanggal pembayaran, jumlah pembayaran, `dikonfirmasi_pada`, dan status penggunaan poin selain `belum_dipilih`.

### 10. `detail_transaksi`

Baris barang dalam satu nota. Harga dan biaya disimpan sebagai snapshot saat transaksi.

| Kolom | Tipe | Null | Default | Keterangan |
| --- | --- | --- | --- | --- |
| `id_transaksi` | INT | Tidak | – | PK, FK → `transaksi.id_transaksi` |
| `no_baris` | INT | Tidak | – | PK; `> 0` |
| `id_persediaan` | INT | Tidak | – | FK → `persediaan.id_persediaan` |
| `jumlah` | INT | Tidak | – | `> 0` |
| `harga_satuan` | DECIMAL(12,2) | Tidak | – | `>= 0` |
| `usia_pengguna` | INT | Tidak | – | `>= 0` |
| `biaya_per_produk` | DECIMAL(14,4) | Tidak | `0.0000` | `>= 0` |
| `potongan_per_produk` | DECIMAL(12,2) | Tidak | `0.00` | `0 <= potongan_per_produk <= harga_satuan` |

### 11. `transaksi_promo`

Tabel penghubung many-to-many antara `transaksi` dan `promo`. Kolom `nominal_potongan` menyimpan potongan aktual setiap promo pada transaksi tersebut. Nilainya adalah snapshot, sehingga tidak dihitung ulang dari definisi promo yang mungkin sudah berubah. Di ORM, tabel ini dipetakan sebagai association object `TransaksiPromo` agar `nominal_potongan` tetap dapat dibaca.

| Kolom | Tipe | Null | Default | Keterangan |
| --- | --- | --- | --- | --- |
| `id_transaksi` | INT | Tidak | – | PK, FK → `transaksi.id_transaksi` |
| `id_promo` | INT | Tidak | – | PK, FK → `promo.id_promo` |
| `nominal_potongan` | DECIMAL(12,2) | Tidak | – | `>= 0` |

---

## Daftar foreign key

| No | Constraint | Kolom | Merujuk ke |
| --- | --- | --- | --- |
| 1 | `fk_produk_rentang` | `produk.id_rentang_usia` | `rentang_usia.id_rentang_usia` |
| 2 | `fk_pengguna_internal_lokasi` | `pengguna_internal.id_lokasi` | `lokasi.id_lokasi` |
| 3 | `fk_persediaan_lokasi` | `persediaan.id_lokasi` | `lokasi.id_lokasi` |
| 4 | `fk_persediaan_produk` | `persediaan.id_produk` | `produk.id_produk` |
| 5 | `fk_persediaan_pengubah` | `persediaan.diperbarui_oleh` | `pengguna_internal.id_pengguna` |
| 6 | `fk_transaksi_lokasi` | `transaksi.id_lokasi` | `lokasi.id_lokasi` |
| 7 | `fk_transaksi_pelanggan` | `transaksi.id_pelanggan` | `pelanggan.id_pelanggan` |
| 8 | `fk_transaksi_pembuat` | `transaksi.created_by` | `pengguna_internal.id_pengguna` |
| 9 | `fk_transaksi_pengubah` | `transaksi.updated_by` | `pengguna_internal.id_pengguna` |
| 10 | `fk_transaksi_penghapus` | `transaksi.deleted_by` | `pengguna_internal.id_pengguna` |
| 11 | `fk_transaksi_metode` | `transaksi.id_metode_pembayaran` | `metode_pembayaran.id_metode_pembayaran` |
| 12 | `fk_detail_transaksi` | `detail_transaksi.id_transaksi` | `transaksi.id_transaksi` |
| 13 | `fk_detail_persediaan` | `detail_transaksi.id_persediaan` | `persediaan.id_persediaan` |
| 14 | `fk_transaksi_promo_transaksi` | `transaksi_promo.id_transaksi` | `transaksi.id_transaksi` |
| 15 | `fk_transaksi_promo_promo` | `transaksi_promo.id_promo` | `promo.id_promo` |

Tidak ada foreign key yang memakai `ON DELETE CASCADE`.

---

## Memeriksa tabel di database lokal

Query baca berikut dapat dijalankan di MySQL Workbench untuk melihat tabel yang ada:

```sql
USE kidz_station;
SHOW TABLES;

SELECT COUNT(*) AS jumlah_tabel
FROM information_schema.TABLES
WHERE TABLE_SCHEMA = 'kidz_station'
  AND TABLE_TYPE = 'BASE TABLE';

SHOW CREATE TABLE rentang_usia;
```

Untuk memeriksa koneksi dan membandingkan tabel dengan model ORM, gunakan `check_database` dan `check_models` pada bagian [skrip cek](#6-jalankan-skrip-cek).

### Model ORM

Kesebelas tabel sudah memiliki model di `backend/app/models/`. Per 23 November 2026, `check_models` melaporkan semuanya **COCOK** dengan database lokal (MariaDB 13.0.2).

| Model | Tabel | Relasi dan catatan |
| --- | --- | --- |
| `RentangUsia` | `rentang_usia` | `daftar_produk`; `batas_akhir_umur` dipetakan sebagai `Computed` (STORED) |
| `Lokasi` | `lokasi` | `daftar_pengguna`, `daftar_persediaan`, `daftar_transaksi` |
| `Produk` | `produk` | `rentang_usia`, `daftar_persediaan` |
| `Pelanggan` | `pelanggan` | `daftar_transaksi` |
| `PenggunaInternal` | `pengguna_internal` | `lokasi`, `persediaan_diperbarui`, `transaksi_dibuat`, `transaksi_diubah`, `transaksi_dihapus` |
| `Promo` | `promo` | `daftar_transaksi` (berisi objek `TransaksiPromo`) |
| `MetodePembayaran` | `metode_pembayaran` | `daftar_transaksi` |
| `Persediaan` | `persediaan` | `lokasi`, `produk`, `pengubah`, `daftar_detail` |
| `Transaksi` | `transaksi` | `lokasi`, `pelanggan`, `metode_pembayaran`, `pembuat`/`pengubah`/`penghapus` (dengan `foreign_keys=` eksplisit), `daftar_detail`, `daftar_promo` |
| `DetailTransaksi` | `detail_transaksi` | PK gabungan `(id_transaksi, no_baris)`; `transaksi`, `persediaan` |
| `TransaksiPromo` | `transaksi_promo` | Association object dengan `nominal_potongan`; `transaksi`, `promo` |

Model ORM memetakan tabel yang sudah dibuat melalui skrip SQL. Aplikasi memuat router yang tercantum pada [daftar endpoint](#7-endpoint-yang-terdaftar).

> `kidz_station.sql` adalah skrip pembuatan struktur untuk database yang **belum** memiliki tabel. Jangan menjalankannya ulang pada database yang sudah berisi tabel dan data.

---

## Struktur repository

```text
kdz_station/
├── backend/                        # FastAPI, akses database, model ORM, skrip cek
├── frontend/                       # React + Vite
├── database/                       # Dokumentasi dan SQL laporan owner
├── docs/                           # Aset Figma dan dokumentasi pendukung
│   └── gambar/                     # ERD Chen, diagram logis, diagram fisik
├── kidz_station.sql                # SQL acuan 11 tabel
└── AGENTS.md                       # Konteks proyek untuk asisten AI
```

Dokumentasi lain: [`database/README.md`](database/README.md) · [`frontend/README.md`](frontend/README.md)
