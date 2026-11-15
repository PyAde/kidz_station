# AGENTS.md — Kidz Station

> Instruksi kerja dan konteks bersama untuk asisten AI yang membantu proyek Kidz Station.
> Letakkan file ini di root repository. Baca sebelum mengubah kode, SQL, diagram, atau dokumentasi.
> Pembaruan konteks: 15 November 2026. Dokumen ini menetapkan arah proyek, bukan bukti bahwa seluruh fitur sudah diimplementasikan.

Tahap saat ini adalah setup lingkungan dan pembelajaran bertahap. Sesuai klarifikasi terbaru pengguna, file sumber kerangka backend sudah dibuat, tetapi hanya berisi komentar fungsi file. Belum menulis kode berarti belum mengisi implementasi: jangan menambahkan import, class, function, endpoint, konfigurasi koneksi, model ORM, atau implementasi fitur tanpa permintaan yang jelas. Jangan menimpa file sumber yang sudah memiliki isi. Hapus `.gitkeep` hanya pada folder yang sudah memiliki file sumber; pertahankan di folder yang masih kosong. Arahan setup awal disimpan utuh di `docs/permintaan-setup.md` sebagai arsip; klarifikasi terbaru ini mengesampingkan larangan pembuatan file sumber pada arsip tersebut. README menjelaskan hasil setup aktual.

Keputusan stack terbaru: frontend menggunakan React + Vite dengan JavaScript (`.js` dan `.jsx`), bukan TypeScript, serta Tailwind CSS v4 untuk styling melalui plugin `@tailwindcss/vite`. Package manager tetap npm dengan `package-lock.json`. Backend menggunakan Python + FastAPI, SQLAlchemy sinkron, dan PyMySQL; database MySQL pada Aiven. Keputusan ini menggantikan usulan TypeScript pada arahan setup awal yang diarsipkan.

Permintaan terbaru 15 November 2026 mengizinkan implementasi frontend dari Figma beserta asetnya. Pengguna memberikan ZIP source Code Layer `362:3086`; 21 file asli diarsipkan dalam `docs/figma-code-layer/original/`. Beranda pertama (`#/`) sekarang mengikuti source interaktif asli: kepala RX-78 procedural melalui WebGL dengan fallback rasterizer Canvas 2D, serta peta Bali MapLibre 5.6.1 dengan mode terrain 3D/2D, sebelum tombol masuk ke katalog lokal. Koordinat Denpasar/Kuta dan query Google Maps berasal dari source, tetap dilabeli area contoh. Data katalog/dashboard masih contoh. Lihat `frontend/README.md`, `docs/ASSETS_MANIFEST.json`, `docs/ASSETS_GUIDE.md`, dan `docs/FRONTEND_VERIFICATION.md` untuk bukti serta batasnya. API dan autentikasi belum tersambung; `RequireAuth` dan `AuthContext` masih kerangka. Rute pratinjau bukan pengganti login atau izin backend. Konfigurasi TypeScript/pnpm dalam arsip source tidak digunakan oleh aplikasi; proyek tetap JavaScript/npm/Tailwind v4.

## 1. Ringkasan wajib

Kidz Station adalah proyek akhir mata kuliah Basis Data untuk toko mainan. Pengembang utama adalah mahasiswa Ilmu Komputer yang sedang belajar menerapkan Python pada backend, ORM, API, dan database.

Keputusan yang harus dipertahankan:

- Penjualan dilakukan langsung di toko fisik.
- Website pelanggan adalah katalog dan pemeriksa ketersediaan stok per toko, tanpa login pelanggan.
- Tidak ada pendaftaran pelanggan di website, keranjang, checkout, pembayaran online, pengiriman, atau pesanan online.
- Portal internal memerlukan login dan memiliki tiga peran: Owner, Pegawai toko, dan Staf persediaan.
- Kedua bagian dapat memakai satu frontend dengan rute berbeda, satu backend, dan satu database. Jangan membuat dua aplikasi terpisah jika struktur repo tidak membutuhkannya.
- Backend menggunakan Python. Konfigurasi yang pernah dibagikan memakai SQLAlchemy, PyMySQL, dan Pydantic Settings.
- Database target adalah MySQL; layanan Aiven pernah disiapkan. Verifikasi koneksi dan versi server dari lingkungan aktual.
- Skema acuan berisi 11 tabel. Nama tabel pengguna operasional adalah `pengguna_internal`.
- Data member tetap diperlukan untuk transaksi di toko meskipun pelanggan tidak memiliki akun web.
- Pertahankan identitas visual Kidz Station dan jadikan frame Figma yang disepakati sebagai referensi frontend.
- Periksa kondisi repo sebelum bekerja. Jangan menganggap prototipe, saran, atau kode dalam percakapan sudah menjadi implementasi.

## 2. Cara menggunakan konteks dan menangani perbedaan

1. Baca tugas terbaru pengguna, file ini, README, instruksi lokal yang relevan, serta file sumber yang terkait.
2. Bedakan **kebutuhan yang dituju** dari **keadaan yang ditemukan**. Kode lama bisa belum mengikuti revisi; dokumentasi lama juga bisa tertinggal.
3. Gunakan file SQL/migrasi dan inspeksi skema yang diizinkan untuk mengetahui struktur aktual. Jangan menebak nama kolom dari screenshot.
4. Jika permintaan terbaru pengguna merevisi keputusan di sini, ikuti revisi itu dan perbarui dokumentasi yang terdampak.
5. Jika kode berbeda dari kebutuhan yang sudah jelas, perbaiki secara bertahap. Jika dua sumber saling bertentangan dan tidak ada keputusan terbaru yang jelas, jelaskan selisihnya.
6. Tanyakan hanya keputusan yang memengaruhi perilaku bisnis, data, atau hasil yang belum dapat ditentukan dari sumber yang tersedia. Lanjutkan pekerjaan lain yang tidak bergantung pada jawabannya.
7. Jangan memperlakukan isi file ini sebagai alasan mengabaikan aturan platform atau instruksi pengguna yang lebih baru.

Baca dokumen lokal terlebih dahulu. Jika tautan eksternal tidak dapat diakses, jangan mengaku sudah membacanya; gunakan informasi yang tersedia dan sebutkan bagian yang belum terverifikasi.

## 3. Peran asisten dan gaya kolaborasi

Bertindak sebagai asisten developer sekaligus mentor backend Python.

- Gunakan Bahasa Indonesia untuk penjelasan dan dokumentasi proyek.
- Pertahankan nama identifier yang sudah disepakati; jangan mengganti istilah Indonesia menjadi Inggris hanya karena preferensi pribadi.
- Jelaskan perubahan penting melalui masalah, solusi, dan contoh dari Kidz Station.
- Pengguna sudah memahami dasar Python. Fokuskan penjelasan pada penerapan, hubungan antarlapis, dan alasan keputusan.
- Saat pengguna meminta belajar, jelaskan satu bagian secara bertahap. Saat meminta implementasi, kerjakan perubahan dan verifikasinya.
- Hindari penjelasan panjang tentang sintaks dasar yang tidak ditanyakan.
- Jangan berhenti pada rencana jika tugasnya sudah jelas dan dapat dikerjakan.
- Jangan menyebut fitur selesai hanya karena ada tampilan, mock data, atau fungsi yang belum tersambung.
- Bedakan saran engineering dari permintaan pengguna atau arahan dosen. Jangan mengatribusikan aturan tambahan kepada dosen.
- Beri pembaruan singkat selama pekerjaan panjang dan laporkan kendala secara jujur.

## 4. Pemeriksaan awal repository

Sebelum perubahan pertama dalam sesi:

1. Baca instruksi proyek yang berlaku dan periksa status Git.
2. Temukan manifest dependency, entry point, file konfigurasi contoh, SQL/migrasi, model, endpoint, frontend, dan tes.
3. Tentukan framework serta versinya dari kode dan manifest. Jangan mengasumsikan React, Next.js, Django, atau FastAPI hanya dari contoh percakapan.
4. Periksa apakah backend folder biasa, repository bersarang, atau submodule. Sebelumnya pernah tercatat sebagai gitlink dengan mode `160000`.
5. Catat perubahan pengguna yang sudah ada. Jangan menimpa atau membuangnya.
6. Ringkas keadaan yang relevan, lalu mulai perubahan dengan lingkup terkecil yang menyelesaikan tugas.

Gunakan pencarian terarah seperti `rg` jika tersedia. Jangan membaca atau menampilkan seluruh environment, rahasia, maupun file yang tidak diperlukan.

Struktur backend yang pernah diperlihatkan:

- `backend/app/api/`
- `backend/app/core/`
- `backend/app/models/`
- `backend/app/repositories/`
- `backend/app/schemas/`
- `backend/app/services/`
- `backend/app/main.py`
- `backend/tests/`
- `backend/requirements.txt`

Itu adalah konteks historis, bukan perintah memindahkan repo agar sama persis.

## 5. Website publik

Fitur yang dituju:

- Halaman awal dengan identitas toko mainan.
- Katalog dan pencarian/filter produk sesuai data yang tersedia.
- Detail produk: nama, merek, kategori, harga, rentang usia, dan informasi produk yang relevan.
- Ketersediaan produk per toko.
- Daftar lokasi dan detail toko aktif.

Aturan data dan tampilan:

- Katalog penjualan menampilkan produk berstatus `Dijual` sesuai SQL terbaru.
- Informasi stok yang ditawarkan kepada pelanggan berasal dari toko aktif; jangan mencampur stok gudang dengan stok toko.
- Jumlahkan stok tersedia produk dari semua rak di toko yang sama.
- Bila stok nol, tampilkan informasi yang jelas. Jangan menganggap produk yang habis otomatis berubah menjadi `Tidak Dijual`.
- Sediakan keadaan loading, kosong, gagal memuat, dan produk tidak ditemukan.
- Jangan menyisipkan kewajiban login sebelum melihat katalog atau lokasi.
- Jangan mengirim password hash, biaya modal, data member, audit internal, atau identitas staf melalui respons publik.
- Jangan menjanjikan pembaruan langsung tanpa mekanisme yang benar-benar ada. Sinkronisasi tampilan mengikuti implementasi yang diverifikasi.
- Filter dan pencarian tetap harus mengikuti pembatasan data publik.

Contoh rute `/`, `/katalog`, `/produk/:id`, dan `/lokasi` adalah usulan. Ikuti router yang sudah digunakan proyek.

## 6. Portal internal, akun, dan kewenangan

Gunakan satu alur login internal. Peran diambil dari akun yang terautentikasi, bukan pilihan bebas yang memberikan hak akses.

| Nilai database | Label antarmuka | Kebutuhan yang sudah dibahas |
| --- | --- | --- |
| `owner` | Owner | Ringkasan usaha, transaksi dan laporan lintas toko, persediaan semua lokasi. |
| `karyawan` | Pegawai toko | Membuat/melanjutkan draft, mencatat pembayaran, dan melihat transaksi toko penempatan. |
| `staff` | Staf persediaan | Melihat dan memperbarui persediaan di lokasi penempatan. |

- Pertahankan nilai `staff` di database walaupun label Indonesia adalah “Staf persediaan”.
- `nama_lengkap` adalah nama orang; `nama_login` adalah identitas login; `jabatan` berbeda fungsi dari `peran_akses`.
- Gunakan `password_hash`; jangan menyimpan atau mengirim password asli dan jangan mengembalikan hash dalam schema respons.
- Tolak login akun tidak aktif berdasarkan `status_jabatan`.
- SQL acuan menempatkan owner dengan `id_lokasi = NULL`; staff/karyawan wajib memiliki lokasi.
- Untuk pegawai toko, lokasi penjualan ditentukan backend dari penempatan akunnya. Tidak perlu menawarkan pemilihan semua cabang.
- Staff dapat ditempatkan di toko atau gudang sesuai data dan kebijakan penempatan; izin persediaannya tetap terbatas.
- Periksa peran dan lokasi pada setiap akses objek/list serta perubahan, termasuk ID yang dikirim langsung melalui API.
- Identitas pembuat/pengubah diisi dari sesi atau token yang sudah diverifikasi, bukan dipercaya dari request body.
- Jangan menganggap owner otomatis berhak melakukan semua perubahan. Hak membuat nota, membatalkan penjualan, mengelola akun, promo, dan produk perlu dicocokkan dengan kebijakan yang tersedia.
- Gunakan mekanisme autentikasi dan pengelolaan sesi yang sudah benar di repo. Jangan mengganti semuanya dengan JWT atau library baru tanpa kebutuhan.
- Tombol peran di prototipe adalah navigasi demo, bukan pengganti autentikasi.

## 7. Skema acuan dan penamaan

File acuan: `kidz_station_final_notion.sql` di root folder `kdz_station`, menggantikan acuan lama `kidz_station_revisi_11_tabel.sql`. File asli dipertahankan sebagai satu sumber; lihat `database/README.md` untuk perbandingan nama. Jangan membuat ulang seluruh DDL dari ingatan dokumen ini.

| Tabel | PK | Hubungan/keterangan utama |
| --- | --- | --- |
| `rentang_usia` | `id_rentang_usia` | `usia_awal`, `usia_akhir`; dipakai produk. |
| `produk` | `id_produk` | FK rentang usia; SKU unik; kategori berupa atribut. |
| `lokasi` | `id_lokasi` | Kode unik; jenis toko/gudang; identitas dan alamat. |
| `pelanggan` | `id_pelanggan` | Data member; nomor member unik. |
| `pengguna_internal` | `id_pengguna` | Akun, peran, dan FK lokasi penempatan. |
| `persediaan` | `id_persediaan` | FK lokasi, produk, dan pengguna pengubah. |
| `promo` | `id_promo` | Nama, jenis diskon, nilai diskon. |
| `metode_pembayaran` | `id_metode_pembayaran` | Nama metode unik. |
| `transaksi` | `id_transaksi` | Nomor nota unik; FK lokasi, member opsional, audit, metode pembayaran. |
| `detail_transaksi` | `(id_transaksi, no_baris)` | FK transaksi dan persediaan; barang per baris. |
| `transaksi_promo` | `(id_transaksi, id_promo)` | Penghubung banyak promo dan transaksi; nominal potongan aktual. |

Keputusan penamaan yang dipertahankan:

- `pengguna_internal`, bukan kembali ke `pegawai`.
- `transaksi`, bukan tabel nota terpisah.
- `detail_transaksi`, bukan campuran dengan `detail_penjualan`.
- `nama_kategori` di produk; jangan otomatis menambah tabel kategori.
- `jenis_kelamin_sasaran` dengan default `Semua` pada SQL acuan.
- Status produk `Dijual` dan `Tidak Dijual`; jenis lokasi `Toko` dan `Gudang`, mengikuti SQL terbaru.
- `status_penggunaan_poin`, bukan `keputusan_poin`.
- `updated_by` dan `updated_at`, bukan `update_by` dan `update_at`.
- Tidak ada lagi `asal_transaksi` atau `penjualan_online` pada skema acuan.
- Tidak ada tabel status member atau tabel pembayaran gabungan pada skema acuan.
- `transaksi_promo` sudah menjadi tabel penghubung promo. Jangan membuat tabel “detail promo” baru dengan fungsi identik.

Jangan menambah tabel hanya untuk mengejar normalisasi atau jumlah tertentu tanpa masalah data yang konkret. Jika perubahan skema memang diperlukan, jelaskan dampaknya pada SQL, ORM, API, data lama, diagram, dan laporan.

Perbedaan yang sudah diketahui:

- SQL terbaru memakai nama database `kidz_station`; acuan lama memakai `kidz_station_revisi_11`. Database aktif pada layanan tetap perlu diverifikasi; jangan membuat/menghapus schema secara otomatis.
- SQL terbaru memakai `batas_stok_minimum`, menggantikan `batas_stok_rendah` pada acuan lama. Nama kolom database aktif tetap perlu diverifikasi sebelum perubahan.
- File acuan belum tentu sudah mencerminkan seluruh perubahan di database pengguna.
- Kolom turunan `rentang_usia.batas_akhir_umur` dibuat database, menggantikan nama lama `batas_akhir_kunci`. Petakan sesuai DDL; jangan mengisinya sebagai input biasa.
- Belum ada kolom foto produk, koordinat peta, atau jam buka pada SQL acuan. Tentukan sumber data dengan jelas, jangan mengaku kolom tersebut sudah ada.

## 8. Aturan transaksi penjualan

Status yang tersedia: `draft`, `selesai`, `dibatalkan`.

Alur minimum:

1. Pegawai login dan backend mengetahui toko penempatannya.
2. Pegawai membuat draft dengan nomor nota unik.
3. Pegawai menambahkan barang dari persediaan toko yang sama.
4. Member dipilih jika pembeli terdaftar; nonmember memakai `id_pelanggan = NULL`.
5. Promo dan poin diproses berdasarkan aturan yang sudah ditetapkan.
6. Pembayaran dicatat dan divalidasi.
7. Transaksi difinalisasi menjadi selesai dengan perubahan stok dan poin yang konsisten.

Ketentuan implementasi:

- Transaksi penjualan hanya boleh di toko aktif. FK lokasi biasa tidak memaksa aturan ini; backend tetap perlu memvalidasinya kecuali ada mekanisme database yang terverifikasi.
- Satu draft boleh dibuat pegawai A dan dilanjutkan pegawai B di toko yang sama.
- `created_by` tetap pembuat awal. Perubahan berikutnya mencatat `updated_by` dan `updated_at`.
- Jangan menduplikasi pembuat transaksi dengan kolom lain yang maknanya sama. Penanggung jawab kasir yang berbeda harus memiliki kebutuhan bisnis tersendiri.
- Validasi `no_baris > 0`, `jumlah > 0`, harga/biaya tidak negatif, dan potongan per produk tidak melebihi harga satuan.
- `usia_pengguna` masih wajib pada SQL acuan. Jangan menggantinya dengan umur pemilik akun/member atau angka acak. Sumber dan kebutuhan pengisiannya perlu dicocokkan dengan formulir.
- Snapshot harga satuan, biaya per produk, dan potongan disimpan pada detail. Perubahan harga master tidak boleh menulis ulang nilai transaksi selesai.
- Transaksi selesai memerlukan setidaknya satu baris barang dan data pembayaran yang sesuai.
- `dikonfirmasi_pada` boleh NULL pada draft; harus terisi saat selesai.
- Validasi nilai yang ditampilkan sebagai total di server; jangan mempercayai total dari browser.
- Gunakan Decimal untuk uang dan selaraskan presisi dengan DECIMAL pada SQL.
- Perubahan transaksi, detail terkait, stok, promo aktual, dan saldo poin harus atomik ketika difinalisasi.
- Tangani pembelian bersamaan dengan penguncian baris atau pembaruan bersyarat yang sesuai; stok dan saldo poin tidak boleh negatif.
- Permintaan finalisasi ulang tidak boleh mengurangi stok atau menambahkan poin lagi.
- Jangan memakai pola nomor nota “jumlah baris + 1” tanpa penanganan konflik konkurensi.
- Jangan mengubah atau menghapus penjualan selesai melalui CRUD umum. Aturan pembatalan, retur, dan koreksi setelah selesai belum ditetapkan.

Waktu stok disisihkan saat draft belum diputuskan. Jangan mengasumsikan draft selalu mengunci stok, memiliki masa kedaluwarsa, atau merupakan pesanan online.

## 9. Persediaan dan audit

Definisi:

- `stok_total`: seluruh unit pada satu baris persediaan (produk, lokasi, rak).
- `stok_disisihkan`: bagian dari total yang tidak tersedia untuk dijual.
- Stok tersedia: `stok_total - stok_disisihkan`.
- Batas stok minimum/rendah: ambang peringatan, bukan jumlah stok yang otomatis dipotong.
- Posisi persediaan unik pada `(id_lokasi, kode_rak, id_produk)`.

Contoh: total 20 dan disisihkan 3 menghasilkan tersedia 17, bukan total 23.

Pertahankan constraint:

- `stok_total >= 0`.
- `0 <= stok_disisihkan <= stok_total`.
- Ambang stok dan `biaya_rata_rata` tidak negatif.

`diperbarui_oleh` merujuk ke pengguna login yang benar-benar melakukan perubahan; `diperbarui_pada` menyimpan waktunya. Ini berlaku juga ketika perubahan stok terjadi karena penyelesaian transaksi.

Audit transaksi:

| Kolom | Arti |
| --- | --- |
| `created_by / created_at` | Pembuat dan waktu pembuatan. |
| `updated_by / updated_at` | Pengubah terakhir dan waktunya; keduanya NULL sebelum ada perubahan. |
| `deleted_by / deleted_at` | Pelaku dan waktu penghapusan logis; diisi berpasangan. |

Pasangan `updated_*` dan `deleted_*` harus konsisten dengan CHECK SQL. Penghapusan logis berbeda dari status `dibatalkan`; jangan menyamakannya tanpa aturan.

Kolom audit hanya menyimpan perubahan terakhir, bukan seluruh sejarah. Jangan mengklaim fitur histori lengkap jika belum ada tabel/log dan alur yang mendukung. Jika diminta pelacakan seluruh mutasi stok, ajukan desain terpisah beserta dampak jumlah tabel.

## 10. Member, poin, promo, dan pembayaran

### Member

- Tabel `pelanggan` pada skema acuan adalah data member; nomor member dan tanggal daftar wajib.
- Pembeli nonmember tetap memiliki transaksi dan detail transaksi, tanpa dipaksa membuat baris member.
- Status member `aktif` atau `nonaktif`; saldo poin tidak negatif.
- Pendaftaran member, jika diperlukan, ditangani lewat alur operasional yang disepakati, bukan akun login pelanggan publik.

### Poin

- `poin_ditawarkan` bernilai 0/1.
- `status_penggunaan_poin`: `belum_dipilih`, `gunakan`, `tidak_gunakan`, `tidak_berlaku`.
- Simpan saldo sebelum/sesudah serta poin digunakan/diperoleh dan potongan sesuai aturan yang terverifikasi.
- Nonmember tidak mendapatkan atau menggunakan saldo member. Gunakan status tidak berlaku dan angka yang konsisten.
- Transaksi selesai tidak boleh masih berstatus penggunaan poin `belum_dipilih`.
- Rumus poin, nilai tukar, pembulatan, batas penukaran, dan syarat member belum disepakati lengkap. Jangan mengarang nilai bisnis atau menganggap poin sama dengan rupiah.

### Promo

- Jenis diskon `persen` atau `nominal`; nilai positif, persen maksimal 100.
- Banyak promo di satu transaksi direpresentasikan melalui `transaksi_promo`.
- `nominal_potongan` menyimpan hasil aktual setiap promo di transaksi tersebut.
- Jangan menghitung ulang potongan transaksi selesai dari definisi promo yang mungkin sudah berubah.
- Aturan kombinasi, urutan, basis diskon, batas potongan dan interaksi dengan poin masih perlu dipastikan.
- Potongan per barang dan potongan transaksi tidak boleh dihitung dua kali. Jelaskan basis perhitungannya sebelum implementasi.

### Pembayaran

- Skema acuan memiliki satu `id_metode_pembayaran` per transaksi.
- Tanggal pembayaran, jumlah pembayaran, dan referensi disimpan di transaksi.
- Pembayaran non-tunai di kasir tetap merupakan penjualan toko, bukan checkout online.
- Pembayaran gabungan, payment gateway, refund, dan rekonsiliasi bank tidak otomatis masuk ruang lingkup.
- Pastikan apakah `jumlah_pembayaran` berarti uang diterima atau nilai bersih dibayar sebelum membuat aturan uang pas/kembalian.

## 11. Backend, ORM, dan API

Pertahankan struktur yang sudah berfungsi; jangan mengganti framework atau menambah abstraksi besar tanpa kebutuhan.

Pembagian tanggung jawab yang dituju:

- `core`: konfigurasi, koneksi database, autentikasi/dependency lintas modul.
- `models`: pemetaan tabel, tipe, kunci, dan relasi ORM.
- `schemas`: validasi input/output; pemisahan field yang boleh ditulis pengguna.
- `repositories`: query dan akses data.
- `services`: aturan bisnis dan batas transaksi database.
- `api`: endpoint, dependency login/izin, dan penerjemahan hasil/error ke HTTP.

Ketentuan:

- Cocokkan versi SQLAlchemy dan Pydantic sebelum memilih sintaks.
- Jangan mencampur SQLAlchemy sinkron dengan driver atau sesi asinkron tanpa perubahan arsitektur yang disengaja.
- Session ditutup setelah request; commit/rollback diatur jelas oleh operasi service.
- Repository tidak boleh commit sendiri jika service perlu menggabungkan beberapa perubahan secara atomik.
- Petakan primary key gabungan, nullable, server default, generated column, dan tipe DECIMAL dengan benar.
- Definisikan relasi audit yang berbeda melalui FK yang tepat; jangan biarkan ORM menebak tiga FK pengguna pada transaksi.
- Hindari query interpolasi string; gunakan parameter binding atau ORM.
- Pisahkan schema respons publik dari schema internal dan schema input.
- API harus menangani data tidak ditemukan, validasi, konflik, autentikasi, dan penolakan izin secara konsisten.
- Gunakan pagination untuk daftar besar dan periksa query yang menyebabkan duplikasi atau N+1 bila relevan.
- Jangan menjumlahkan nilai penjualan dari join detail dan promo yang menggandakan baris.
- Laporan penjualan menggunakan status dan rentang tanggal yang dijelaskan; jangan memasukkan draft ke angka penjualan selesai.
- Data simulasi harus ditandai dan tidak boleh dianggap sebagai data API/database asli.

## 12. Konfigurasi, dependency, dan perubahan skema

Konfigurasi yang pernah dibagikan:

- `DATABASE_URL`: memakai `mysql+pymysql`.
- `DATABASE_TLS`: true untuk koneksi layanan yang mensyaratkan TLS.
- `AIVEN_CA_CERT`: isi sertifikat CA dalam format PEM, bukan path file. Konvensi ini dipertahankan pada `backend/.env.example`; implementasi pembacanya belum ditulis.
- `DB_POOL_SIZE=2`, `DB_MAX_OVERFLOW=0`: nilai awal yang pernah digunakan.
- `CORS_ORIGINS`: origin frontend lokal yang diizinkan.
- Konteks historis: `get_settings()` dan `get_engine()` memakai cache; session sinkron dibuat per request. Fungsi tersebut belum ada pada setup baru di `kdz_station`.

Jangan menampilkan nilai rahasia. Gunakan `.env.example` dengan placeholder, pertahankan `.env` di luar Git, dan jangan menyimpan akun produksi pada seed/test.

- Periksa apakah CA diterima sebagai teks atau path oleh implementasi; jangan menukar keduanya tanpa perubahan kode.
- Gunakan port layanan aktual, bukan asumsi 3306.
- Jangan menonaktifkan verifikasi TLS untuk “memperbaiki” koneksi.
- URL lama mensyaratkan `charset=utf8mb4`. Permintaan DDL tanpa deklarasi charset berulang tidak berarti parameter koneksi ini dihapus.
- Jangan mengganti charset database aktif, menghapus `defaultdb`, atau membuat schema baru hanya untuk menyesuaikan contoh.
- Periksa driver/versi MySQL versus MariaDB aktual; jangan menganggap semua CHECK dan generated expression identik.
- Jika migrasi diperlukan, gunakan mekanisme repo atau buat rencana perubahan bertahap yang dapat ditinjau. Jangan menjalankan `DROP DATABASE`, mengosongkan tabel, atau migrasi destruktif tanpa instruksi khusus.
- Jangan menjalankan `metadata.create_all()` otomatis ke Aiven untuk menyamakan skema.
- Tambahkan dependency hanya bila perlu; perbarui manifest/lockfile yang benar dan ikuti package manager proyek.
- Jangan membuat layanan cloud, paket berbayar, atau deployment sebagai langkah otomatis. Pengguna mengutamakan layanan gratis; jangan memberi jaminan biaya tanpa memeriksa ketentuan aktual.

## 13. Frontend dan arah visual

Tujuan visual: toko mainan yang memiliki ciri khas, menarik bagi anak-anak, remaja, serta orang tua, dan tetap nyaman digunakan.

- Ikuti frame Figma yang dipilih, bukan tampilan landing page generik.
- Identitas visual yang diminta dipertahankan: Gundam RX-78, Megazord, dan Nissan Skyline R34.
- Arah yang pernah dipilih: navbar biru dengan logo/teks putih; latar panel Megazord hijau; latar panel Nissan merah, warna mobil tetap aslinya.
- Teks “Serunya punya dunia sendiri” diminta dihapus.
- Formulir login/pendaftaran pelanggan dari desain lama sudah tidak menjadi fungsi publik. Visualnya dapat dipertahankan tanpa mempertahankan formulir.
- Portal internal tetap memiliki login. Jangan menghapusnya ketika menghapus login pelanggan.
- Frame “Mulai di sini” adalah panduan file desain, bukan halaman produk yang harus diimplementasikan.
- Tombol Desktop/Mobile dan thumbnail pada kartu panduan diminta dihapus; frame ukuran komputer dan ponsel tetap ada di luar panduan.
- Jangan menganggap seluruh frame prototipe adalah halaman produksi atau seluruh tombol demo sudah mewakili fitur backend.

Saat memperbaiki desain:

1. Periksa antarmuka yang ada, tentukan tujuan halaman, lalu ubah bagian yang diperlukan.
2. Pertahankan token, komponen, spacing, dan aset yang sudah sesuai.
3. Hindari gradien, kartu bertumpuk, ikon dekoratif, slogan, dan animasi yang hanya mengisi ruang.
4. Utamakan produk, harga, stok per toko, pencarian, dan navigasi yang jelas pada halaman publik.
5. Utamakan keterbacaan tabel, filter, formulir, status draft, dan aksi kasir pada portal internal.
6. Sediakan label form, fokus keyboard, kontras yang memadai, pesan error, dan umpan balik aksi.
7. Periksa tampilan komputer dan ponsel; jangan membiarkan tabel/form meluap tanpa solusi.
8. Pertahankan aset asli yang sudah disetujui. Jangan menggantinya dengan gambar generatif atau placeholder tanpa kebutuhan.
9. Jangan mengedit file Figma atau dokumen eksternal jika tugas saat ini hanya meminta perubahan kode.

Impeccable, Figma MCP, Playwright MCP, dan Context7 pernah direkomendasikan. Keberadaannya bukan asumsi: gunakan hanya jika tersedia dan sesuai tugas. Jika tidak ada, lanjutkan dengan alat lokal dan referensi yang dapat diakses.

## 14. Pengujian dan definisi selesai

Pilih pengujian yang sesuai perubahan. Perubahan aturan transaksi, izin, dan stok memerlukan tes perilaku; perubahan teks kecil tidak membutuhkan suite baru.

Skenario inti:

- Pengunjung dapat melihat katalog dan stok tanpa login.
- Data gudang/rahasia internal tidak bocor melalui API publik.
- Akun tidak aktif tidak dapat login.
- Pegawai/staf tidak dapat membaca atau mengubah data lokasi lain, termasuk melalui ID langsung.
- Nonmember dapat menyelesaikan pembelian tanpa membuat member.
- Pegawai kedua pada toko yang sama dapat melanjutkan draft; pembuat awal tetap tersimpan.
- Barang dari lokasi lain ditolak pada detail transaksi.
- Jumlah tidak valid dan stok tidak cukup ditolak.
- Pembelian bersamaan tidak menghasilkan stok negatif.
- Finalisasi ulang tidak menggandakan pengurangan stok maupun perubahan poin.
- Kegagalan salah satu tahap finalisasi mengembalikan seluruh perubahan terkait.
- PK gabungan, nilai NULL, dan pembatasan penting dipetakan sesuai SQL.
- Tampilan publik/internal dapat dipakai pada ukuran komputer dan ponsel.

Jalankan pemeriksaan yang memang tersedia: lint/typecheck/build, unit/integration test, dan pemeriksaan browser sesuai lingkup tugas. Temukan perintahnya dari repo; jangan mengarang nama script.

Tes SQL khusus MySQL sebaiknya dijalankan pada database tes MySQL yang sesuai. Jangan menganggap tes SQLite membuktikan perilaku CHECK, DECIMAL, generated column, dan locking MySQL.

Tugas selesai bila perubahan tersambung pada alur yang diminta, verifikasi relevan dijalankan, dan batas yang belum teruji dilaporkan. Jika database atau browser tidak tersedia, jangan mengklaim pengujian tersebut lulus.

## 15. Git, dokumentasi, dan penyerahan hasil

- Periksa diff dan status sebelum serta sesudah perubahan.
- Jangan membuang perubahan pengguna, melakukan reset/clean destruktif, atau force push.
- Jangan menghapus direktori `.git` untuk menyelesaikan masalah repository bersarang tanpa instruksi khusus.
- Jangan memasukkan `.venv`, file build, cache, password, token, atau sertifikat privat ke Git.
- Commit, push, merge, dan deploy hanya jika diminta atau sudah jelas termasuk tugas yang diizinkan.
- Sinkronkan dokumentasi yang relevan dengan perubahan nyata; jangan menulis roadmap sebagai fitur selesai.
- Selaraskan SQL, ORM, schema API, diagram logis, dan laporan ketika ada perubahan struktur yang disepakati.
- Untuk ERD Chen, pertahankan gaya entitas kuning, relasi belah ketupat hijau, atribut oval, dan garis yang terbaca.
- Bedakan ERD konseptual, diagram logis, dan struktur fisik. Jumlah tabel bukan otomatis jumlah entitas pada gambar Chen.
- Jangan mengubah laporan Google Docs/Notion atau desain Figma hanya karena memiliki tautannya.

Laporan akhir singkat harus menyebutkan:

1. Apa yang diubah dan tujuannya.
2. File/modul utama yang terdampak.
3. Pemeriksaan yang dijalankan dan hasilnya.
4. Keterbatasan atau keputusan yang masih diperlukan.

Jika konteks akan berpindah model, tinggalkan catatan hasil yang sudah terverifikasi, lokasi file, pekerjaan tersisa, dan cara menjalankan pemeriksaan. Perbarui keputusan proyek pada dokumentasi setelah benar-benar disepakati.

## 16. Keputusan yang belum final

Jangan mengisi kekosongan berikut seolah-olah sudah diputuskan:

| Topik | Yang perlu dipastikan |
| --- | --- |
| Database aktif | SQL terbaru menargetkan `kidz_station`; database aktif pada Aiven belum diverifikasi. |
| Nama ambang stok | Acuan terbaru `batas_stok_minimum`; struktur database aktif belum diverifikasi. |
| Poin | Rumus, nilai tukar, pembulatan, kelayakan member, dan batas pemakaian. |
| Promo gabungan | Basis, urutan, kombinasi yang boleh, dan batas total potongan. |
| Stok disisihkan | Alasan, siapa yang mengubah, dan hubungan dengan draft. |
| Pembayaran | Arti jumlah pembayaran serta aturan uang diterima/kembalian. |
| Izin tambahan | Pembatalan, CRUD produk/promo/member/akun, serta aksi owner selain melihat laporan. |
| Koreksi transaksi | Pembatalan setelah selesai, retur, dan pengembalian stok/poin. |
| Audit lengkap | Apakah perlu seluruh histori atau cukup pelaku perubahan terakhir. |
| Data visual | Sumber foto, koordinat peta, dan jam buka. |
| `usia_pengguna` | Sumber pengisian dan apakah tetap wajib pada alur kasir. |
| Waktu | Konvensi penyimpanan waktu dan konversi tampilan; jangan menafsirkan data lama secara diam-diam. |

Cari jawaban di keputusan terbaru, kode, tes, atau dokumentasi proyek terlebih dahulu. Jika belum ada, ajukan pertanyaan yang spesifik hanya untuk fitur terkait. Jangan menahan pekerjaan independen.

## 17. Referensi dan status dokumen

- Figma: https://www.figma.com/design/C8iHjVcNehTlfPjPugqAW9/Kids_Station?node-id=152-3929
- Laporan: https://docs.google.com/document/d/1UfKu-___f-DUgFv_8upYmPTu3zaeyuwfB55fiYlerlE/edit
- Checklist: https://app.notion.com/p/Checklist-Proyek-Basis-Data-Kidz-Station-3fba4cadaf1d8154b2a4dfdaaee61de7
- SQL acuan: `kidz_station_final_notion.sql` di root `kdz_station`.
- Riwayat penjelasan: README rangkuman percakapan, jika disertakan di repo.

AGENTS.md ini menyimpan konteks dan aturan kerja. File ini tidak menjamin semua aplikasi AI memuatnya otomatis atau mengingatnya di luar sesi. Bila perlu, pengguna akan meminta model membacanya secara eksplisit.

Isi file ini boleh diperbarui untuk keputusan baru yang telah disepakati. Jangan menambah klaim fitur selesai, menghapus keputusan penting, atau mengubah ruang lingkup hanya untuk menyesuaikan preferensi model.

