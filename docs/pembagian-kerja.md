# Pembagian pekerjaan frontend dan backend

Saat ini kedua bagian hanya disiapkan lingkungannya. Daftar di bawah adalah tanggung jawab saat implementasi nanti, bukan fitur yang sudah selesai.

| Bagian | Pekerjaan utama | Contoh Kidz Station |
| --- | --- | --- |
| Frontend — React + Vite, JavaScript | Membuat tampilan `.jsx`, logika antarmuka `.js`, navigasi, formulir, dan pemanggilan API. Menampilkan keadaan loading, kosong, gagal, dan berhasil. | Pengunjung memilih toko dan melihat stok Gundam yang dikirim API. |
| Backend — Python + FastAPI | Menerima request API, memvalidasi input, memeriksa izin, menerapkan aturan bisnis, dan menentukan data yang boleh keluar. | Hanya mengembalikan stok toko aktif serta menyembunyikan biaya modal dan identitas staf. |
| Akses database — SQLAlchemy sinkron + PyMySQL | Backend menjalankan query dan mengatur transaksi ke MySQL sesuai SQL 11 tabel. | Menghitung stok tersedia dari `stok_total - stok_disisihkan` dan menjumlahkan seluruh rak toko yang sama. |
| Dikerjakan bersama | Menyepakati nama field, bentuk request/response, filter, pagination, pesan error, serta perilaku layar. | Memastikan stok nol ditampilkan jelas dan tidak dianggap produk berhenti dijual. |

Frontend tidak terhubung langsung ke MySQL. Backend tetap memvalidasi request meskipun formulir browser sudah melakukan validasi. Website publik tidak memiliki login pelanggan; login hanya untuk portal internal. Kedua antarmuka memakai satu frontend, satu backend, dan satu database.

## Cara membagi satu fitur

1. Sepakati kebutuhan dan kontrak API bersama: data apa yang diminta, data apa yang dikembalikan, dan kondisi gagal.
2. Frontend menyiapkan interaksi dan tampilan sesuai kontrak ketika tahap implementasi diizinkan. Bila memakai data simulasi, beri penanda dan jangan menyebutnya terhubung ke database.
3. Backend menyiapkan validasi, query, dan response sesuai kontrak, lalu menguji aturan data dan izin.
4. Sambungkan keduanya dan periksa hasil sebenarnya, termasuk stok nol, toko tidak aktif, data tidak ditemukan, dan kegagalan koneksi.

Jumlah anggota dan nama penanggung jawab belum ditentukan pada setup ini. Pembagian mengikuti tanggung jawab tersebut dan dapat disesuaikan dengan tim.

## Pelajaran pertama: pelanggan mengecek stok di satu toko

```text
Browser → request HTTP → backend → query database → response → browser
```

Pengunjung memilih produk dan toko. Browser mengirim ID keduanya melalui request HTTP ke API. Backend memvalidasi ID, memeriksa produk berstatus `Dijual` dan lokasi aktif berjenis `Toko`, lalu meminta stok tersedia dari database. Database mengembalikan hasil query; backend membentuk response JSON yang aman untuk publik. React menampilkan stok tersebut tanpa meminta pengunjung login.

**API** adalah kesepakatan komunikasi browser dan backend. **ORM** membantu Python memetakan tabel/relasi serta menyusun query; ORM bekerja di backend, bukan di browser. **Database** menyimpan data, sedangkan backend mengatur kapan dan bagaimana data boleh dibaca/diubah. Belum ada endpoint atau query aplikasi untuk alur ini pada setup.

## Urutan file yang nanti dipelajari

1. File `__init__.py`: pahami susunan paket Python sebelum menghubungkan modul. `app/__init__.py` menandai paket backend; `core/__init__.py` paket kebutuhan bersama; `api/__init__.py` paket endpoint HTTP; `models/__init__.py` paket pemetaan tabel; `schemas/__init__.py` paket validasi input/response; `repositories/__init__.py` paket query; dan `services/__init__.py` paket aturan bisnis. Saat ini tidak ada import atau registrasi apa pun di dalamnya.
2. `backend/app/main.py`: calon pintu masuk dan tempat objek FastAPI. Pelajari request dan response terlebih dahulu; objek aplikasi belum dibuat.
3. `backend/app/core/config.py`: tempat membaca dan memvalidasi konfigurasi seperti variabel pada `.env`, sebelum nilai itu dipakai modul lain.
4. `backend/app/core/database.py`: tempat menggunakan konfigurasi untuk menyiapkan koneksi TLS, engine, dan session SQLAlchemy sinkron. Belum ada koneksi yang dibuat.
5. `backend/app/models/base.py`: tempat kelas dasar ORM yang kelak digunakan bersama oleh model tabel. Model tabel dipelajari bertahap sesuai fitur.
6. `backend/app/schemas/`: bentuk input dan response publik tanpa data rahasia.
7. `backend/app/repositories/`: query produk/lokasi/persediaan yang dibutuhkan.
8. `backend/app/services/`: aturan bisnis yang menggabungkan validasi dan query.
9. `backend/app/api/`: endpoint fitur dan penerjemahan hasil/error menjadi response HTTP.
10. `frontend/src/`: entry point dan tampilan `.jsx` serta pemanggilan API `.js`, setelah ada permintaan implementasi.

Sebelas file kerangka Python tersebut sudah dibuat dengan komentar singkat, tanpa import, class, function, endpoint, konfigurasi koneksi, atau model ORM. File sumber yang sudah memiliki isi harus dipertahankan. `.gitkeep` hanya dipakai pada folder yang masih kosong. Urutan ini merupakan panduan belajar; pengisian implementasi menunggu permintaan yang jelas. Kita tidak langsung mengimplementasikan seluruh ORM, autentikasi, atau transaksi sekaligus.
