# Kidz Station

Kidz Station adalah sistem informasi toko mainan yang kami buat untuk proyek akhir mata kuliah Basis Data. Aplikasinya terbagi dua. Website publik bisa dibuka siapa saja untuk melihat katalog dan mengecek stok di tiap toko tanpa login. Portal internal dipakai oleh Owner (`owner`), Pegawai toko (`karyawan`), dan Staf persediaan (`staff`), masing-masing dengan hak akses sendiri.

Jual beli tetap dilakukan langsung di toko. Website ini tidak punya keranjang, checkout, ataupun pembayaran online.

## Alur proyek

### Alur pengguna

1. Pengunjung membuka katalog untuk melihat produk, lokasi toko, dan rentang usia, lalu mengecek apakah stoknya ada di toko tertentu.
2. Pegawai toko mencari member dengan nomor telepon atau nomor member, atau mendaftarkan member baru. Di halaman kasir, pegawai membuat nota `draft`, menambahkan barang satu per satu, memilih promo dan poin member, lalu memasukkan data pembayaran supaya nota berstatus `selesai`. Nota yang masih `draft` juga bisa dibatalkan.
3. Staf persediaan mengurus data produk dan stok di lokasi tempat ia ditugaskan. Produk yang belum pernah punya stok boleh dihapus.
4. Owner bisa mengakses semua lokasi, mengelola produk, membaca semua nota, dan melihat laporan produk terlaris, penjualan, kategori, stok menipis, serta pegawai.

Sebagian aturan ini juga dijaga di database. Misalnya, nota tidak bisa berstatus `selesai` tanpa data pembayaran (CHECK `ck_transaksi_selesai`), dan nomor telepon member harus unik karena kasir mencari member lewat nomor itu. Aturan kasir yang lain, seperti poin, promo, dan stok, dijelaskan di [Aturan Bisnis Kasir](docs/ATURAN_BISNIS_KASIR.md).

### Rancangan basis data

Database `kidz_station` berisi 11 tabel InnoDB. Struktur lengkapnya ada di [`database/kidz_station.sql`](database/kidz_station.sql).

ERD Chen menggambarkan entitas, relasi, dan kardinalitas pada tingkat konseptual.

![ERD Chen Kidz Station](docs/gambar/erd_chen.png)

Diagram logis menunjukkan tabel hasil normalisasi lengkap dengan PK, FK, UQ, dan kardinalitasnya.

![Diagram logis basis data Kidz Station](docs/gambar/diagram_logis.png)

> Diagram logis ini belum diperbarui. Kolom `batas_stok_rendah` sekarang bernama `batas_stok_minimum`, dan `pelanggan.no_telepon` sudah UNIQUE. Kalau ada perbedaan, ikuti `database/kidz_station.sql`.

Diagram struktur fisik memuat tipe data, NOT NULL, dan 15 foreign key.

![Diagram struktur fisik basis data Kidz Station](docs/gambar/diagram_fisik.png)

## Instalasi

### Prasyarat

- Python 3.14
- Node.js 22.12.0 atau lebih baru, dengan npm 10 atau lebih baru (`frontend/.nvmrc` memakai Node.js 26.13.0)
- MySQL Server 8.0 atau MariaDB yang kompatibel (database pengembangan kami memakai MariaDB 13.0.2)
- Git

Perintah di bawah memakai PowerShell di Windows. Kalau kamu memakai Linux atau macOS, aktifkan venv dengan `source .venv/bin/activate` dan ganti `copy` dengan `cp`.

### 1. Clone repository

```powershell
git clone https://github.com/PyAde/kidz_station.git
cd kidz_station
```

### 2. Buat database dan isi data contoh

Jalankan dari root repository:

```powershell
mysql -u root -p -e "source database/kidz_station.sql"
mysql -u root -p -e "source database/kidz_station_data_dummy.sql"
```

Baris pertama membuat database `kidz_station` beserta 11 tabelnya. Baris kedua mengisi data contoh fiktif. Kalau data contoh tidak diimpor, katalog akan kosong dan belum ada akun untuk login. Di MariaDB, perintah `mysql` bisa diganti dengan `mariadb`.

> `database/kidz_station.sql` hanya untuk database yang **belum** punya tabel, dan `database/kidz_station_data_dummy.sql` hanya untuk tabel yang masih kosong. Jangan jalankan lagi kalau database sudah berisi data.

Buat juga satu akun MySQL untuk backend yang boleh membaca dan menulis ke database `kidz_station`.

### 3. Siapkan dan jalankan backend

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
copy .env.example .env
```

Backend butuh `SECRET_KEY` untuk menandatangani token login, panjangnya minimal 32 karakter. Buat nilai acaknya dengan:

```powershell
python -c "import secrets; print(secrets.token_hex(32))"
```

Setelah itu isi `backend/.env`:

```env
DB_HOST=127.0.0.1
DB_PORT=3306
DB_USER=isi_user_mysql
DB_PASSWORD=isi_password_mysql
DB_NAME=kidz_station
DB_TLS=false
SECRET_KEY=isi_hasil_perintah_di_atas
```

Simpan `.env` di komputer sendiri saja dan jangan di-commit.

Akun dari data contoh belum punya password. Atur password-nya dengan perintah di bawah, ganti `fajar.owner` dengan akun yang ingin dipakai, lalu ketik password minimal 8 karakter saat diminta (ketikannya tidak tampil di layar). Kalau `--simpan` tidak ditulis, skrip cuma mencoba lalu membatalkan perubahannya (rollback).

```powershell
python -m app.scripts.atur_password fajar.owner --simpan
```

Jalankan server:

```powershell
python -m uvicorn app.main:app --reload
```

API bisa dicoba lewat [Swagger UI](http://127.0.0.1:8000/docs).

### 4. Jalankan frontend

Biarkan backend tetap jalan, lalu buka terminal baru di root repository:

```powershell
cd frontend
npm install
npm run dev
```

Website bisa dibuka di [127.0.0.1:5173](http://127.0.0.1:5173/), sedangkan halaman login internal ada di [127.0.0.1:5173/#/internal/login](http://127.0.0.1:5173/#/internal/login).

## Skrip cek

Jalankan dari folder `backend/` dengan venv aktif. Skrip ini tidak menyimpan perubahan data: ada yang hanya membaca, dan yang menguji perubahan akan melakukan rollback di akhir. Rollback tidak mengembalikan nilai `AUTO_INCREMENT`, jadi nomor id berikutnya bisa melompat.

```powershell
# Koneksi database dan kecocokan model ORM
python -m app.checks.core.check_database
python -m app.checks.models.check_models

# Pengujian API (akan meminta password akun uji)
python -m app.checks.api.check_api_kasir
python -m app.checks.api.check_api_laporan
python -m app.checks.api.check_api_member
python -m app.checks.api.check_api_staff
```

Cek API memakai akun `hadi.tk01`, `gita.tk01`, `fajar.owner`, `joko.gd01`, dan `indah.tk02`, jadi atur dulu password akun-akun itu seperti di langkah 3. Skrip cek untuk core, model, DAO, schema, dan service lainnya ada di `backend/app/checks/`.

## Struktur proyek

```text
kidz_station/
├── backend/                    # API FastAPI
│   ├── app/
│   │   ├── main.py             # Titik masuk aplikasi (uvicorn app.main:app)
│   │   ├── core/               # Konfigurasi, koneksi database, keamanan, token, normalisasi telepon
│   │   ├── models/             # Model ORM untuk 11 tabel dan session database
│   │   ├── dao/                # Query akses data
│   │   ├── schemas/            # Validasi request dan respons (Pydantic)
│   │   ├── services/           # Aturan bisnis dan batas transaksi database
│   │   ├── api/                # Endpoint dan pengecekan login/peran
│   │   ├── scripts/            # Skrip utilitas, misalnya atur_password
│   │   └── checks/             # Skrip cek
│   │       ├── core/
│   │       ├── models/
│   │       ├── dao/
│   │       ├── schemas/
│   │       ├── services/
│   │       └── api/
│   ├── requirements.in         # Daftar dependensi langsung
│   ├── requirements.txt        # Dependensi Python dengan versi terkunci
│   └── .env.example            # Template konfigurasi backend
├── frontend/                   # React + Vite
│   ├── src/
│   │   ├── main.jsx            # Titik masuk React
│   │   ├── routes/             # Hash routing (AppRouter.jsx)
│   │   ├── pages/              # Halaman publik dan portal internal
│   │   ├── layouts/            # Kerangka halaman
│   │   ├── components/         # Komponen yang dipakai ulang
│   │   ├── services/           # Pemanggilan API backend
│   │   ├── context/            # State login
│   │   ├── visuals/            # Kepala RX-78 interaktif dan peta Bali
│   │   ├── assets/             # Gambar dan aset visual
│   │   ├── data/               # Data contoh, foto produk, koordinat toko
│   │   └── styles/             # CSS dan Tailwind
│   ├── public/                 # File statis dan lisensi pihak ketiga
│   ├── scripts/                # Skrip verifikasi aset dan halaman
│   ├── vite.config.js          # Konfigurasi Vite dan proxy /api
│   ├── package.json
│   └── .nvmrc                  # Versi Node.js untuk nvm
├── database/
│   ├── kidz_station.sql        # Struktur database (11 tabel)
│   ├── kidz_station_data_dummy.sql  # Data contoh fiktif
│   ├── query_laporan_owner.sql # Query laporan owner
│   └── README.md               # Urutan menjalankan file SQL
├── docs/
│   ├── ATURAN_BISNIS_KASIR.md  # Aturan poin, promo, stok, dan pembayaran
│   ├── KONTRAK_API.md          # Bentuk request dan respons API
│   ├── gambar/                 # ERD Chen, diagram logis, diagram fisik
│   ├── assets-figma/           # Daftar dan manifest aset dari Figma
│   ├── figma-code-layer/       # Source asli Code Layer Figma
│   ├── frontend-preview/       # Screenshot halaman frontend
│   ├── interactive-preview/    # Screenshot kepala RX-78 dan peta
│   └── ASSETS_MANIFEST.json    # Inventaris aset
└── AGENTS.md                   # Konteks proyek untuk asisten AI
```

Dokumentasi lain: [Kontrak API](docs/KONTRAK_API.md), [Aturan Bisnis Kasir](docs/ATURAN_BISNIS_KASIR.md), [`database/README.md`](database/README.md), dan [`frontend/README.md`](frontend/README.md).
