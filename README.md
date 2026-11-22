# Kidz Station

Proyek akhir mata kuliah Basis Data: sistem informasi toko mainan **Kidz Station**.

- **Website publik**: katalog produk dan cek ketersediaan stok per toko, tanpa login pelanggan.
- **Portal internal**: login untuk tiga peran, yaitu Owner (`owner`), Pegawai toko (`karyawan`), dan Staf persediaan (`staff`).
- Penjualan dilakukan langsung di toko fisik. Tidak ada keranjang, checkout, atau pembayaran online.

| Bagian | Teknologi |
| --- | --- |
| Database | MySQL lokal, nama database `kidz_station`, engine InnoDB |
| Backend | Python, SQLAlchemy 2 (sinkron), PyMySQL, Pydantic Settings |
| Frontend | React (JavaScript) + Vite |

---

## Struktur database

Sumber acuan: [`kidz_station_final_notion.sql`](kidz_station_final_notion.sql) (revisi 15 November 2026).

Revisi 22 November 2026 menjadikan `pelanggan.no_telepon` wajib (NOT NULL) dan unik (`uq_pelanggan_telepon`), supaya kasir dapat mencari member lewat nomor telepon. Revisi ini **sudah diterapkan di database lokal**, tetapi **belum dimasukkan ke file SQL acuan di repo**. File tersebut masih menulis `no_telepon VARCHAR(20) DEFAULT NULL` tanpa UNIQUE telepon. Tabel di README ini mengikuti struktur database lokal setelah revisi.

| Ringkasan | Jumlah |
| --- | --- |
| Tabel | 11 |
| Kolom | 87 |
| Foreign key | 15 |
| CHECK constraint | 34 |
| UNIQUE (di luar PK) | 9 (8 di file SQL acuan + `uq_pelanggan_telepon`) |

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

### Diagram relasi (Mermaid)

```mermaid
erDiagram
    rentang_usia ||--o{ produk : "dipakai"
    lokasi |o--o{ pengguna_internal : "penempatan"
    lokasi ||--o{ persediaan : "menyimpan"
    produk ||--o{ persediaan : "distok"
    pengguna_internal ||--o{ persediaan : "memperbarui"
    lokasi ||--o{ transaksi : "tempat"
    pelanggan |o--o{ transaksi : "member"
    pengguna_internal ||--o{ transaksi : "created_by"
    pengguna_internal |o--o{ transaksi : "updated_by / deleted_by"
    metode_pembayaran |o--o{ transaksi : "dibayar"
    transaksi ||--o{ detail_transaksi : "berisi"
    persediaan ||--o{ detail_transaksi : "diambil"
    transaksi ||--o{ transaksi_promo : "mendapat"
    promo ||--o{ transaksi_promo : "diterapkan"

    rentang_usia {
        int id_rentang_usia PK
        int usia_awal
        int usia_akhir
        varchar batas_akhir_umur "generated"
    }
    lokasi {
        int id_lokasi PK
        varchar kode_lokasi UK
        varchar nama_lokasi
        varchar jenis_lokasi
        varchar alamat_lokasi
        varchar no_telepon
        tinyint aktif
    }
    produk {
        int id_produk PK
        varchar nama_kategori
        int id_rentang_usia FK
        varchar sku UK
        varchar nama_produk
        varchar merek
        varchar jenis_kelamin_sasaran
        decimal harga_jual
        varchar status_produk
    }
    pelanggan {
        int id_pelanggan PK
        varchar nomor_member UK
        varchar nama_pelanggan
        varchar no_telepon UK
        date tanggal_lahir
        date tanggal_daftar
        varchar status_member
        int saldo_poin
    }
    pengguna_internal {
        int id_pengguna PK
        varchar nama_lengkap
        varchar jabatan
        tinyint status_jabatan
        varchar nama_login UK
        varchar password_hash
        varchar peran_akses
        int id_lokasi FK
    }
    persediaan {
        int id_persediaan PK
        int id_lokasi FK
        int id_produk FK
        varchar kode_rak
        int stok_total
        int stok_disisihkan
        int batas_stok_minimum
        decimal biaya_rata_rata
        int diperbarui_oleh FK
        timestamp diperbarui_pada
    }
    promo {
        int id_promo PK
        varchar nama_promo
        varchar jenis_diskon
        decimal nilai_diskon
    }
    metode_pembayaran {
        int id_metode_pembayaran PK
        varchar nama_metode UK
    }
    transaksi {
        int id_transaksi PK
        varchar nomor_nota UK
        datetime tanggal_transaksi
        int id_lokasi FK
        int id_pelanggan FK
        varchar status_transaksi
        int created_by FK
        datetime created_at
        int updated_by FK
        datetime updated_at
        int deleted_by FK
        datetime deleted_at
        tinyint poin_ditawarkan
        varchar status_penggunaan_poin
        datetime dikonfirmasi_pada
        int saldo_poin_sebelum
        int poin_digunakan
        int poin_diperoleh
        int saldo_poin_sesudah
        decimal potongan_poin
        int id_metode_pembayaran FK
        datetime tanggal_pembayaran
        decimal jumlah_pembayaran
        varchar referensi_pembayaran
    }
    detail_transaksi {
        int id_transaksi PK, FK
        int no_baris PK
        int id_persediaan FK
        int jumlah
        decimal harga_satuan
        int usia_pengguna
        decimal biaya_per_produk
        decimal potongan_per_produk
    }
    transaksi_promo {
        int id_transaksi PK, FK
        int id_promo PK, FK
        decimal nominal_potongan
    }
```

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

- Format `no_telepon` dijaga di aplikasi, bukan lewat CHECK database. Fungsi `normalisasi_telepon` di `backend/app/core/telepon.py` merapikan masukan seperti `0812-3456-7890` atau `+62 812 3456 7890` menjadi `081234567890`. Fungsi ini disiapkan untuk dipakai sebelum nomor disimpan atau dicari. Karena belum ada endpoint, saat ini fungsi tersebut baru dipakai oleh `check_pelanggan` untuk memeriksa data yang sudah ada.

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

Tabel penghubung many-to-many antara `transaksi` dan `promo`. Kolom `nominal_potongan` menyimpan potongan aktual setiap promo pada transaksi tersebut.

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

Pemeriksaan dari backend (jalankan dari folder `backend` dengan virtual environment aktif):

```bash
python -m app.core.check_database            # koneksi dan jumlah tabel
python -m app.core.check_models              # struktur model ORM dibandingkan dengan database
python -m app.core.check_rentang_usia        # isi rentang_usia lewat ORM
python -m app.core.check_metode_pembayaran   # isi metode_pembayaran lewat ORM
python -m app.core.check_produk              # produk beserta rentang usianya
python -m app.core.check_promo               # isi promo lewat ORM
python -m app.core.check_pelanggan           # format nomor telepon member
python -m app.core.check_pengguna_internal   # akun internal dan lokasinya, tanpa password_hash
```

Semua skrip di atas hanya membaca data.

Model ORM yang sudah ada di `backend/app/models/`: `RentangUsia`, `Lokasi`, `Produk`, `Pelanggan`, `PenggunaInternal`, `Promo`, dan `MetodePembayaran`. Model `persediaan`, `transaksi`, `detail_transaksi`, dan `transaksi_promo` belum dibuat.

> `kidz_station_final_notion.sql` adalah skrip pembuatan struktur untuk database yang **belum** memiliki tabel. Jangan menjalankannya ulang pada database yang sudah berisi tabel dan data.

### Skrip SQL pendukung

Saat ini satu-satunya file SQL di repo adalah `kidz_station_final_notion.sql`. Skrip migrasi telepon member, data dummy, penghapusan dummy, dan kode `.dbml` belum disimpan di repo. Sebelum memakai skrip-skrip itu, tambahkan dulu ke repo dan periksa isinya.

Data contoh di database lokal (misalnya akun internal) adalah data fiktif untuk latihan. `password_hash` pada data contoh hanya penanda, bukan hash sungguhan.

---

## Struktur repository

```text
kdz_station/
├── backend/                        # Python: config, koneksi database, model ORM
├── frontend/                       # React + Vite
├── database/                       # Dokumentasi database
├── docs/                           # Aset Figma dan dokumentasi pendukung
│   └── gambar/                     # ERD Chen, diagram logis, diagram fisik
├── kidz_station_final_notion.sql   # SQL acuan 11 tabel
└── AGENTS.md                       # Konteks proyek untuk asisten AI
```

Dokumentasi lain: [`database/README.md`](database/README.md) · [`frontend/README.md`](frontend/README.md)
