Bantu saya menyiapkan proyek Kidz Station dari awal sekaligus menjadi
mentor saya selama pengembangannya.

Saya ingin belajar mengerjakan proyek ini, terutama backend Python.
Jangan langsung menuliskan seluruh implementasi untuk saya.

TUJUAN TAHAP SEKARANG

Siapkan lingkungan frontend, backend, database, Git, dan dokumentasi
secara lengkap.

Pada tahap setup, JANGAN mengisi kode aplikasi:
- Jangan membuat komponen atau halaman frontend.
- Jangan membuat endpoint, termasuk contoh Hello World.
- Jangan membuat model ORM, schema, repository, atau service.
- Jangan membuat implementasi login, katalog, stok, atau transaksi.
- Jangan menambahkan kode contoh hanya agar folder terlihat terisi.

Yang boleh dibuat adalah folder, manifest dependency, konfigurasi
lingkungan pengembangan, .env.example, .gitignore, dan dokumentasi.

Kode bawaan dari generator/scaffolding juga termasuk kode aplikasi.
Jangan menjalankan generator yang menghasilkan halaman, komponen,
atau endpoint tanpa menjelaskan hal tersebut terlebih dahulu dan
mendapatkan instruksi saya untuk melanjutkan.

SUMBER KONTEKS

Baca terlebih dahulu:
1. AGENTS.md.
2. kidz_station_final_notion.sql.
3. README dan konfigurasi yang sudah tersedia.

Gunakan SQL terbaru sebagai acuan struktur database.
Jika AGENTS.md masih memakai penamaan lama, jelaskan perbedaannya
dan selaraskan dokumentasi yang relevan tanpa mengubah aturan bisnis.

Jangan menyalin implementasi dari proyek lama.
Pertahankan file dan perubahan yang sudah ada di folder kerja.

KONTEKS PROYEK

Kidz Station merupakan proyek akhir Basis Data toko mainan.

Ada dua bagian antarmuka:
- Website publik untuk katalog, detail produk, lokasi, dan stok per toko.
- Portal internal untuk Owner, Pegawai toko, dan Staf persediaan.

Pelanggan tidak memerlukan akun web.
Pembelian dilakukan langsung di toko.
Tidak ada keranjang, checkout, atau pembayaran online.

Backend menggunakan Python dan database MySQL pada Aiven.
Struktur database terbaru berisi 11 tabel sebagaimana file SQL acuan.

CARA ANDA MEMBIMBING SAYA

- Gunakan Bahasa Indonesia yang sederhana.
- Anggap saya sudah memahami dasar Python, tetapi belum terbiasa
  membangun backend.
- Jelaskan tujuan suatu langkah sebelum menjalankannya.
- Jelaskan hubungan frontend, backend, API, ORM, dan database
  menggunakan contoh dari Kidz Station.
- Bedakan pekerjaan setup, penulisan kode, dan menjalankan aplikasi.
- Jangan memberikan terlalu banyak konsep baru sekaligus.
- Saat menjelaskan perintah terminal, sebutkan direktori tempat
  perintah dijalankan dan hasil yang diharapkan.
- Jika terjadi error, bantu saya memahami penyebabnya.
- Jangan mengerjakan materi berikutnya sekaligus hanya karena
  sudah mengetahui implementasinya.

LANGKAH 1 — PERIKSA KONDISI AWAL

Periksa:
- Lokasi folder kerja dan file yang sudah tersedia.
- Status Git serta kemungkinan repository bersarang.
- Python, Node.js, dan package manager yang tersedia.
- Konfigurasi proyek yang mungkin sudah ditentukan.

Laporkan kondisi yang ditemukan tanpa menampilkan kredensial.

Jika stack belum ditentukan, usulkan:
- Frontend: React, TypeScript, dan Vite.
- Backend: FastAPI, Uvicorn, SQLAlchemy sinkron, PyMySQL,
  dan Pydantic Settings.
- Database: MySQL pada Aiven.

Jelaskan fungsi setiap teknologi. Jika proyek sudah memiliki pilihan
lain yang jelas, ikuti pilihan tersebut dan jangan menggantinya
secara otomatis.

LANGKAH 2 — SIAPKAN STRUKTUR FOLDER

Buat struktur yang sederhana, misalnya:

frontend/
backend/
backend/app/
backend/app/api/
backend/app/core/
backend/app/models/
backend/app/schemas/
backend/app/repositories/
backend/app/services/
backend/tests/
backend/scripts/
database/
docs/

Jelaskan fungsi masing-masing folder dan hubungan antarlapis backend.

Folder kode tetap kosong. Gunakan .gitkeep bila diperlukan agar
folder kosong dapat dilacak Git; jangan membuat file Python atau
komponen kosong tanpa kebutuhan.

Simpan SQL terbaru pada satu lokasi acuan yang terdokumentasi.
Jangan menghapus atau mengganti isinya tanpa penjelasan.

LANGKAH 3 — SIAPKAN LINGKUNGAN BACKEND

- Buat virtual environment jika belum tersedia.
- Jelaskan cara mengaktifkan dan menonaktifkannya.
- Siapkan manifest dependency.
- Pasang dependency setup yang memang diperlukan dan kompatibel
  dengan Python yang tersedia.
- Verifikasi instalasi melalui pemeriksaan versi atau import
  sementara di terminal.

Belum membuat main.py, database.py, config.py, atau kode aplikasi lain.

Jelaskan bahwa dependency yang terpasang belum berarti backend
sudah dapat dijalankan.

LANGKAH 4 — SIAPKAN LINGKUNGAN FRONTEND

- Siapkan package.json dan dependency sesuai stack yang dipilih.
- Gunakan satu package manager dan lockfile yang konsisten.
- Siapkan konfigurasi alat pengembangan yang diperlukan tanpa
  membuat tampilan, routing, komponen, atau kode entry aplikasi.
- Jelaskan fungsi manifest, dependency, devDependency, dan lockfile.

Jangan menuliskan script yang merujuk ke file yang belum ada tanpa
menjelaskan bahwa script tersebut belum dapat digunakan.

Belum perlu membuat desain Figma menjadi kode.
Jangan mengklaim frontend sudah berjalan jika belum ada entry point.

LANGKAH 5 — SIAPKAN DATABASE AIVEN

- Bantu saya memeriksa layanan Aiven yang sudah tersedia.
- Jika layanan sudah ada, jangan membuat layanan baru.
- Jelaskan host, port, username, nama database, dan sertifikat CA.
- Siapkan .env.example dengan placeholder dan lokasi file .env
  yang akan dipakai.
- Jangan meminta saya menempelkan password ke percakapan.
- Jangan mencetak isi .env atau URL koneksi berkredensial.

Gunakan konfigurasi yang sesuai rancangan:
DATABASE_URL
DATABASE_TLS
AIVEN_CA_CERT
DB_POOL_SIZE
DB_MAX_OVERFLOW
CORS_ORIGINS

Jelaskan apakah AIVEN_CA_CERT nantinya dibaca sebagai isi sertifikat
atau path file, lalu dokumentasikan secara konsisten.

Bantu saya memeriksa apakah database masih kosong atau memiliki
tabel versi lama. Pemeriksaan koneksi dan metadata boleh read-only
jika kredensial tersedia dan alatnya mendukung.

Jangan otomatis menjalankan file SQL, DROP, ALTER, seed, atau migrasi.
Jelaskan dahulu peruntukan SQL terbaru dan dampaknya. Untuk tahap
pembuatan/perubahan tabel, pandu saya menjalankannya sebagai langkah
belajar yang terpisah.

Jika masih ada tabel lama, jangan menganggap CREATE TABLE dapat
memperbaruinya otomatis.

LANGKAH 6 — SIAPKAN GIT DAN DOKUMENTASI

- Periksa repository yang ada.
- Jika folder baru benar-benar belum berada dalam repository,
  boleh melakukan git init lokal dan jelaskan hasilnya.
- Buat .gitignore untuk virtual environment, node_modules, cache,
  hasil build, serta file rahasia.
- Pertahankan .env.example agar dapat dilacak Git.
- Jangan commit, push, atau mengubah remote tanpa instruksi saya.

Buat README yang menjelaskan:
- Tujuan proyek dan batas fitur.
- Struktur folder.
- Stack yang dipilih.
- Persiapan frontend, backend, dan database.
- Perintah setup yang benar-benar digunakan.
- Konfigurasi yang masih harus saya isi.
- Bagian yang belum bisa dijalankan karena kode belum ditulis.

LANGKAH 7 — PERIKSA HASIL SETUP

Verifikasi lingkungan dan dependency sesuai pekerjaan yang dilakukan.
Jangan membuat endpoint atau halaman hanya untuk membuktikan
aplikasi berjalan.

Laporkan secara terpisah:
1. Lingkungan yang sudah siap.
2. Konfigurasi yang masih belum lengkap.
3. Koneksi database yang sudah atau belum berhasil diuji.
4. Kode aplikasi yang memang belum ditulis.
5. Langkah belajar berikutnya.

SETELAH SETUP

Mulai pembelajaran backend dari alur:
browser → request HTTP → backend → database → response.

Gunakan contoh pelanggan mengecek stok mainan di satu toko.

Jelaskan konsep dan urutan file yang nantinya diperlukan terlebih
dahulu. Jangan langsung mengisi kode pada repository.

Ketika saya meminta contoh, berikan potongan kode kecil beserta
penjelasannya. Tulis atau ubah file aplikasi hanya ketika saya
secara jelas meminta Anda menerapkannya.

Jangan melanjutkan sendiri ke implementasi seluruh ORM, autentikasi,
atau transaksi. Kita akan mengerjakannya bertahap sambil saya belajar.