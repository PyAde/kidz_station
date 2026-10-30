# Simulasi Kidz Station

Sebuah toko mainan mencatat pembelian yang dilayani pegawai, baik untuk pelanggan yang terdaftar sebagai member maupun yang bukan member. Kidz Station hanya menjadi gambaran untuk simulasi tugas ini.

Setiap nota memuat rincian mainan, jumlah, harga, potongan, dan usia pengguna mainan. Pegawai yang membuat nota atau pegawai lain dapat menyelesaikan transaksi setelah pembayaran dan pilihan poin dicatat.

Database diperlukan untuk mengetahui produk, lokasi, stok yang siap dijual, pelanggan, pegawai, dan riwayat penjualan. Harga dan biaya pada nota membantu melihat kembali transaksi sesuai keadaan saat penjualan.

## Aturan utama

- Satu produk pada satu rak dan lokasi memiliki satu catatan persediaan. Perubahan jumlah memperbarui stok pada catatan itu. Produk yang sama boleh dicatat pada rak atau lokasi lain.
- Stok cadangan adalah bagian dari stok fisik. Stok siap dijual adalah stok dikurangi stok cadangan.
- Nota boleh memiliki beberapa baris untuk produk atau persediaan yang sama, misalnya jika potongan berbeda. Gabungkan baris hanya jika sumber persediaan, usia pengguna, harga, biaya, potongan, dan rincian lain yang memengaruhi transaksi sama. Kebutuhan stok harus dijumlahkan untuk semua baris dengan sumber persediaan yang sama.
- Draft boleh belum memiliki pegawai yang menyelesaikan transaksi. Nota selesai wajib mencatat pegawai tersebut; pegawai pembuat nota dan penyelesai boleh orang yang sama.
- Pelanggan boleh memilih penggunaan poin. Usia pembeli dan usia pengguna mainan adalah hal berbeda. Satu nota memiliki satu pelunasan dan satu metode pembayaran.
- Penyelesaian transaksi harus menjaga stok, poin, pembayaran, dan status dalam satu transaksi, memeriksa hak akses, mencegah stok terjual berlebih dan menolak finalisasi ulang.

Aturan checkout dan hak akses di atas adalah **kebutuhan yang belum diimplementasikan**. Konversi poin, batas diskon, metode login, zona waktu, dan pembulatan belum diputuskan. Saat ini hanya tersedia halaman awal dan endpoint health; tidak ada penggabungan baris otomatis ataupun checkout.

## Stack dan konfigurasi

Frontend memakai React, TypeScript, Vite, dan Tailwind CSS; backend memakai FastAPI, SQLAlchemy 2.x, dan PyMySQL. Target deployment adalah Aiven MySQL, Render Web Service untuk backend, dan Render Static Site untuk frontend. Rancangan rinci ada di `../README (3).md`, dengan keputusan terbaru di `../README1.md`.

Di CachyOS/Fish, dari direktori proyek:

```fish
source .venv/bin/activate.fish
python -m pip install -r backend/requirements.txt
cd frontend
npm install
cd ..
cp backend/.env.example backend/.env
```

Jika virtual environment belum ada, buat sekali dengan `python -m venv .venv`. Untuk development, instal Node.js dan npm. `backend/.env` tidak boleh masuk repository.

### Aiven MySQL

Buat atau pilih database dan akun aplikasi dengan izin sesuai kebutuhan pada Aiven. Jangan gunakan akun administrator aplikasi untuk operasi normal. Isi `DATABASE_URL` di `backend/.env` dengan host, port, pengguna, kata sandi, dan nama database Aiven, memakai format `mysql+pymysql://...?...charset=utf8mb4`; percent-encode karakter khusus pada nama pengguna dan kata sandi URL. Isi `AIVEN_CA_CERT` dengan isi PEM CA proyek Aiven dan biarkan `DATABASE_TLS=true`. Untuk file `.env`, isi PEM dapat ditulis sebagai nilai multiline di antara tanda kutip. Gunakan hostname Aiven asli agar validasi sertifikat dan hostname berhasil. Jangan simpan kredensial dalam kode atau variabel `VITE_*`.

Backend menggunakan TLS dengan verifikasi CA dan hostname, `pool_pre_ping`, serta pool default dua koneksi tanpa overflow per proses. Hitung batas total sebagai `(DB_POOL_SIZE + DB_MAX_OVERFLOW) × jumlah proses × jumlah instance`, termasuk instance lama dan baru saat deployment, dan sisakan kapasitas untuk administrasi. Atur `DB_POOL_SIZE` dan `DB_MAX_OVERFLOW` sesuai batas layanan Aiven. Akses jaringan Aiven harus mengizinkan koneksi Render sesuai konfigurasi layanan Anda.

### Database kosong dan database yang sudah ada

`database/01_schema.sql` adalah instalasi awal untuk database yang benar-benar kosong; `database/02_dummy.sql` berisi data latihan opsional. Keduanya tidak aman dijalankan ulang dan bukan migrasi. Periksa database target sebelum menjalankan SQL dengan klien MySQL yang dikonfigurasi menggunakan TLS dan CA Aiven. Jika database sudah berisi data, bandingkan struktur aktual dan siapkan migrasi khusus yang ditinjau; jangan jalankan ulang instalasi atau hapus data. Kondisi database Aiven belum diketahui.

Model mempertahankan delapan tabel, kunci detail `(id_penjualan, no_baris)`, dan constraint yang ada pada SQL. Periksa `SELECT VERSION()` dan engine tabel di server target; engine harus mendukung transaksi dan foreign key. `GET /api/health` hanya memeriksa proses aplikasi, bukan koneksi database.

### Menjalankan lokal

```fish
cd backend
uvicorn app.main:app --reload
```

Pada terminal lain, jalankan `cd frontend` lalu `npm run dev`. Tanpa `VITE_API_BASE_URL`, Vite meneruskan `/api` ke backend lokal. Database lokal opsional tersedia di `compose.yaml`; isi `.env` di direktori proyek sesuai `.env.example`, jalankan `docker compose up -d`, lalu gunakan URL host `127.0.0.1:3307` dan `DATABASE_TLS=false` **hanya untuk database lokal tersebut**. `docker compose stop` menghentikan layanan tanpa menghapus volume. Backend di container Compose akan memakai host `mysql` dan port 3306.

### Deployment Render

`render.yaml` menyiapkan Web Service dan Static Site. Hubungkan repository ke Render melalui Blueprint, lalu isi variabel backend `DATABASE_URL`, `AIVEN_CA_CERT`, dan `CORS_ORIGINS` di pengaturan Render. `CORS_ORIGINS` adalah daftar origin frontend yang tepat, dipisahkan koma, misalnya `https://nama-situs.onrender.com` tanpa garis miring di akhir. Isi `VITE_API_BASE_URL` pada Static Site dengan URL HTTPS Web Service tanpa `/api`, lalu build ulang frontend setelah nilainya berubah. Nilai `VITE_*` terlihat oleh browser dan hanya boleh berisi informasi publik.

Backend dijalankan dengan `uvicorn app.main:app --host 0.0.0.0 --port $PORT`; health check Render memakai `/api/health`. Frontend dibangun dengan `npm install && npm run build`, menerbitkan `dist`, dan rewrite `/*` ke `/index.html` disiapkan untuk navigasi sisi klien. Penyiapan ini belum berarti layanan telah dipublikasikan atau koneksi Aiven telah teruji.

Rujukan: [koneksi PyMySQL Aiven](https://aiven.io/docs/products/mysql/howto/connect-with-python), [sertifikat CA Aiven](https://aiven.io/docs/platform/concepts/tls-ssl-certificates), [Render Blueprint](https://render.com/docs/blueprint-spec), dan [rewrite Static Site](https://render.com/docs/redirects-rewrites).
