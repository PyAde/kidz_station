
<<<<<<< HEAD
=======
Proyek akhir Basis Data untuk toko mainan. Tahap sekarang adalah **setup lingkungan dan pembelajaran bertahap**. Dependency, folder, dan file sumber kerangka backend serta frontend disiapkan. File aplikasi masih berisi komentar; pengecualian frontend hanya konfigurasi alat dan directive Tailwind CSS. Implementasi aplikasi belum ditulis dan frontend belum menampilkan aplikasi React.

Website publik nantinya menyediakan katalog, detail produk, lokasi, dan stok per toko tanpa login pelanggan. Portal internal nantinya memakai login Owner, Pegawai toko, dan Staf persediaan. Penjualan berlangsung langsung di toko; tidak ada keranjang, checkout, pembayaran online, atau pengiriman.

Arahan setup awal disimpan utuh di [docs/permintaan-setup.md](docs/permintaan-setup.md). Keputusan terbaru pengguna mengganti usulan TypeScript menjadi **JavaScript** dan memperjelas bahwa file sumber backend serta frontend boleh dibuat tanpa implementasi. Klarifikasi terbaru mengesampingkan larangan membuat file sumber pada arsip awal. Baca juga [AGENTS.md](AGENTS.md) sebelum bekerja. Jangan membuat implementasi aplikasi tanpa permintaan yang jelas dan jangan menjalankan generator yang mengisi halaman atau endpoint.

## Stack yang dipilih

| Bagian | Teknologi | Fungsi |
| --- | --- | --- |
| Frontend | React dan React DOM | Menyusun dan menampilkan antarmuka di browser; implementasi nanti memakai `.js`/`.jsx`. |
| Alat frontend | Vite dan plugin React | Menyediakan server pengembangan dan build ketika entry point aplikasi sudah ditulis. |
| Styling frontend | Tailwind CSS v4 dan plugin Vite | Memproses utility CSS saat pengembangan/build; desain belum diimplementasikan. |
| Package manager frontend | npm | Memasang dependency dan menjaga `package-lock.json`. |
| Backend | Python dan FastAPI | Menerima request HTTP, memvalidasi input, dan mengirim response API. |
| Server backend | Uvicorn | Menjalankan aplikasi FastAPI setelah objek aplikasinya dibuat. |
| Akses data | SQLAlchemy 2.0 sinkron | Membantu query, pemetaan tabel melalui ORM, serta transaksi database. |
| Driver database | PyMySQL dengan dukungan RSA | Menghubungkan Python ke MySQL; extra RSA memasang cryptography untuk dukungan autentikasi MySQL. |
| Validasi/konfigurasi | Pydantic 2 dan Pydantic Settings | Memvalidasi data serta membaca konfigurasi lingkungan ketika kode pembacanya dibuat. |
| Database target | MySQL pada Aiven | Menyimpan data sesuai SQL revisi 11 tabel; layanan aktual belum diuji. |

Lingkungan yang ditemukan: Python **3.14.9**, Node.js **26.13.0**, npm **12.2.1**. Virtual environment baru memakai Python sistem, terpisah dari environment proyek lama yang sempat aktif. `.nvmrc` mencatat versi Node yang digunakan. Versi paket aktual tercatat pada `backend/requirements.txt` dan `frontend/package-lock.json`.

## Struktur folder

```text
kdz_station/
├── AGENTS.md
├── README.md
├── .gitignore
├── kidz_station_final_notion.sql     # Satu sumber SQL; belum dijalankan
├── frontend/
│   ├── README.md                   # Fungsi folder dan urutan belajar frontend
│   ├── package.json
│   ├── package-lock.json
│   ├── .nvmrc
│   ├── vite.config.js              # Konfigurasi alat, bukan halaman aplikasi
│   ├── index.html                  # Calon entry HTML; hanya komentar
│   └── src/                        # Kerangka React; CSS hanya aktivasi Tailwind
├── backend/
│   ├── .env.example
│   ├── requirements.in             # Dependency langsung dan batas versinya
│   ├── requirements.txt            # Versi hasil instalasi yang dikunci
│   ├── .venv/                      # Lokal; diabaikan Git
│   ├── app/
│   │   ├── __init__.py             # Penanda paket backend
│   │   ├── main.py                 # Calon pintu masuk FastAPI
│   │   ├── api/__init__.py         # Paket endpoint dan izin pada batas HTTP
│   │   ├── core/
│   │   │   ├── __init__.py         # Paket kebutuhan bersama
│   │   │   ├── config.py           # Calon pembaca konfigurasi
│   │   │   └── database.py         # Calon pengaturan koneksi dan session
│   │   ├── models/
│   │   │   ├── __init__.py         # Paket pemetaan tabel
│   │   │   └── base.py             # Calon kelas dasar ORM
│   │   ├── schemas/__init__.py      # Paket validasi input dan bentuk response
│   │   ├── repositories/__init__.py # Paket query database
│   │   └── services/__init__.py     # Paket aturan bisnis dan transaksi atomik
│   ├── tests/                      # Tes perilaku saat fitur dibuat
│   └── scripts/                    # Tempat alat operasional yang kelak diperlukan
├── database/README.md              # Peruntukan SQL dan perbedaan acuan lama
└── docs/
    ├── permintaan-setup.md          # Arsip arahan awal tanpa perubahan
    ├── database-aiven.md            # Panduan konfigurasi lokal dan inspeksi
    └── pembagian-kerja.md           # Tanggung jawab tim dan alur belajar
```

Sebelas file Python di `backend/app/` hanya berisi komentar singkat tentang fungsi masing-masing file. Belum ada import, class, function, endpoint, konfigurasi koneksi, atau model ORM. Kerangka frontend mencakup entry, routing, layout, komponen, halaman publik/internal, service API, context autentikasi, dan styling. File HTML serta JavaScript/JSX aplikasi hanya berisi komentar; `src/styles/index.css` hanya menambahkan aktivasi Tailwind, sedangkan `tokens.css` masih komentar. Belum ada implementasi UI, routing, autentikasi, atau pemanggilan API. Fungsi setiap kelompok dan urutan belajar dijelaskan pada [frontend/README.md](frontend/README.md).

`.gitkeep` dihapus pada folder yang sudah berisi file sumber; tetap dipertahankan di `backend/tests/`, `backend/scripts/`, `frontend/src/assets/images/`, dan `frontend/src/assets/icons/` yang masih kosong.

## Persiapan backend

Perintah berikut dijalankan dari folder **`kdz_station`** saat setup awal. Tujuannya membuat environment terpisah dan memasang dependency yang kompatibel dengan Python tersedia:

```bash
/usr/bin/python3 -m venv backend/.venv
backend/.venv/bin/python -m pip install --disable-pip-version-check --no-cache-dir -r backend/requirements.in
```

Hasil instalasi kemudian dikunci ke `requirements.txt` menggunakan keluaran `pip freeze`. Untuk mengulangi instalasi sesuai versi yang sudah dikunci, jalankan dari **`kdz_station`**:

```bash
backend/.venv/bin/python -m pip install -r backend/requirements.txt
```

Untuk bekerja manual di terminal Bash dari **`kdz_station`**, aktifkan environment:

```bash
source backend/.venv/bin/activate
python --version
python -m pip check
```

Hasil yang diharapkan: Python 3.14.9 dan `No broken requirements found.`. `deactivate` menonaktifkan environment di terminal tersebut. Aktivasi tidak diperlukan jika memakai path lengkap `backend/.venv/bin/python`.

Dependency yang terpasang belum berarti backend dapat dijalankan. Belum ada objek aplikasi FastAPI; perintah menjalankan Uvicorn ditambahkan setelah kita menulis entry point pada tahap belajar berikutnya.

## Persiapan frontend

Perintah instalasi awal berikut dijalankan dari **`kdz_station/frontend`**, tanpa generator:

```bash
npm install --save-exact --cache /tmp/kdz-station-npm-cache react react-dom
npm install --save-dev --save-exact --cache /tmp/kdz-station-npm-cache vite @vitejs/plugin-react
```

`--cache` digunakan karena direktori cache default berada di luar area tulis sesi setup. Untuk instalasi ulang sesuai lockfile, dari **`kdz_station/frontend`** jalankan:

```bash
npm ci --cache /tmp/kdz-station-npm-cache
npm ls --depth=0
```

Hasil yang diharapkan: dependency terpasang dan daftar paket tidak melaporkan paket hilang. `package.json` adalah manifest identitas/dependency proyek. `dependencies` memuat React dan React DOM yang dipakai aplikasi; `devDependencies` memuat Vite, plugin React, Tailwind CSS 4.3.5, dan `@tailwindcss/vite` 4.3.5 untuk pengembangan/build. Kedua paket Tailwind ditambahkan setelah setup awal tanpa mengubah versi React/Vite. `package-lock.json` mengunci versi lengkap beserta dependency turunannya. Gunakan npm saja agar tidak muncul beberapa lockfile.

Konfigurasi Vite menyiapkan alamat lokal `127.0.0.1:5173` dengan port tetap. Plugin Tailwind v4 sudah ditambahkan dan `src/styles/index.css` memuat `@import "tailwindcss";`, mengikuti [panduan resmi Tailwind untuk Vite](https://tailwindcss.com/docs/installation/using-vite). Tidak diperlukan konfigurasi Tailwind v3 seperti `tailwind.config.js` atau directive `@tailwind base/components/utilities` untuk setup ini.

Script `npm run dev`, `npm run build`, dan `npm run preview` sudah tersedia dari folder `frontend/`. Calon entry `index.html` dan `src/main.jsx` tetap hanya berisi komentar dan belum terhubung; stylesheet juga belum dimuat oleh entry. Server alat dapat berjalan atau build menghasilkan HTML kerangka, tetapi hasil tersebut belum menjadi aplikasi React yang berfungsi. Prasyarat, batas pemeriksaan, dan urutan implementasi tersedia pada [frontend/README.md](frontend/README.md). Belum disiapkan script lint, tes fitur, atau `typecheck`.

## Persiapan database

Acuan tunggal: [kidz_station_final_notion.sql](kidz_station_final_notion.sql). File dipertahankan di root dan tidak diubah. Lihat [database/README.md](database/README.md) untuk 11 tabel dan selisih penamaan dengan acuan lama.

Template konfigurasi tersedia di [backend/.env.example](backend/.env.example). Dari **`kdz_station`**, pengguna dapat membuat file lokal hanya jika belum ada:

```bash
cp -n backend/.env.example backend/.env
```

Edit `backend/.env` secara lokal: isi host, port aktual, username, password yang di-percent-encode pada URL, nama database aktual, dan isi sertifikat CA. Jangan menempelkan password ke percakapan. `AIVEN_CA_CERT` berisi **teks sertifikat PEM**, bukan path. Pembaca konfigurasi belum diimplementasikan; file `.env` belum otomatis digunakan aplikasi.

Belum ditemukan kredensial lokal saat pemeriksaan awal. Koneksi Aiven, versi MySQL, nama schema aktif, dan keberadaan tabel lama **belum diuji**. Tidak dibuat layanan baru dan tidak dijalankan SQL, seed, atau migrasi. Panduan dan metadata read-only tersedia di [docs/database-aiven.md](docs/database-aiven.md).

## Git dan pemeriksaan setup

Folder ini mengikuti repository induk **`/home/pyade/Dokumen/Kidz_Station`**. Tidak dibuat repository bersarang atau diubah remote. Gitlink proyek lama `website kidz station` dan perubahan lain di induk tetap dipertahankan. Saat meninjau hanya folder ini, jalankan `git status --short -- .` dari **`kdz_station`**. Karena file baru belum di-stage, `git diff` biasa belum menampilkan isinya.

`.gitignore` melindungi `.env`, sertifikat, `.venv`, `node_modules`, cache, dan hasil build; `.env.example` tetap boleh dilacak. Tidak dilakukan commit atau push.

Hasil pemeriksaan setup pada 13 November 2026:

| Pemeriksaan | Hasil |
| --- | --- |
| `backend/.venv/bin/python -m pip --no-cache-dir check`, dari `kdz_station` | Lulus; tidak ada dependency Python yang rusak. |
| Import sementara FastAPI, Uvicorn, SQLAlchemy, PyMySQL, Pydantic, Pydantic Settings, cryptography | Lulus; tidak membuat file aplikasi. |
| `npm ls --depth=0`, dari `frontend` | Lulus: React/React DOM 19.3.1, Vite 8.3.8, plugin React 6.3.0, Tailwind dan plugin Vite 4.3.5. |
| `node --check vite.config.js`, dari `frontend` | Lulus; sintaks konfigurasi JavaScript valid. |
| Pemuatan konfigurasi lewat `resolveConfig` Vite | Lulus; plugin termuat, alamat/port sesuai, tanpa menjalankan server. |
| Konsistensi manifest/lockfile dan template dotenv | Lulus; enam variabel setup, CA teks multiline, dan CORS JSON. |
| Kerangka sumber dan aturan ignore Git | File aplikasi hanya komentar, kecuali aktivasi Tailwind pada CSS frontend; `.gitkeep` dipertahankan pada folder yang masih kosong, rahasia/dependency lokal diabaikan, `.env.example` tetap dapat dilacak. |
| SQL lokal | Ditemukan 11 `CREATE TABLE`; hanya dibaca, belum dieksekusi. |
| Koneksi dan metadata Aiven | Belum diuji; kredensial lokal belum tersedia. |

Backend terpasang: FastAPI 0.162.6, Uvicorn 0.54.0, SQLAlchemy 2.0.57, PyMySQL 1.2.4, Pydantic 2.14.3, Pydantic Settings 2.16.3. Tes fitur, browser, serta tes MySQL belum dijalankan karena kode aplikasi/kredensial belum tersedia. Pemeriksaan setup frontend lanjutan dicatat pada [frontend/README.md](frontend/README.md); pemeriksaan dependency atau build kerangka tidak membuktikan fitur aplikasi sudah bekerja.

## Pembagian pekerjaan dan langkah belajar berikutnya

Frontend mengurus tampilan browser dan interaksi pengguna. Backend mengurus API, validasi, hak akses, aturan bisnis, dan database. Keduanya menyepakati format request/response; frontend tidak menyimpan kredensial database. Panduan tim: [docs/pembagian-kerja.md](docs/pembagian-kerja.md).

Pelajaran berikutnya adalah alur **browser → request HTTP → backend → database → response**, memakai contoh pelanggan mengecek stok mainan di satu toko. Bahas dulu kontrak API dan fungsi file kerangka yang sudah tersedia. Pengisian implementasi menunggu instruksi yang jelas; ORM, login, dan transaksi dikerjakan bertahap.
>>>>>>> 0a238bd (chore: lengkapi fondasi frontend dan dokumentasi)
