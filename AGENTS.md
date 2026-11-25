# AGENTS.md — Kidz Station

> Instruksi kerja dan konteks bersama untuk asisten AI yang membantu proyek Kidz Station.
> Letakkan file ini di root repository. Baca sebelum mengubah kode, SQL, diagram, atau dokumentasi.
> Pembaruan konteks: 23 November 2026 (pemetaan ORM 11 tabel selesai; sebelumnya 22 November 2026, revisi nomor telepon member, Opsi B). Dokumen ini membedakan keputusan proyek, hasil yang sudah diperiksa, dan pekerjaan yang masih direncanakan.

## 0. Status terbaru dan titik melanjutkan pekerjaan

Database sekarang digunakan **secara lokal**, dengan nama `kidz_station`. Pengguna telah menjalankan perintah berikut dari direktori `backend` dengan virtual environment aktif:

```bash
python -m app.checks.core.check_database
```

Hasil yang dilaporkan:

```text
Tes koneksi: 1
Database: kidz_station
Jumlah tabel: 11
TLS: tidak aktif
```

Makna hasil ini: koneksi backend ke database lokal berhasil dan terdapat 11 tabel. Hasil ini belum membuktikan bahwa endpoint, autentikasi, atau proses bisnis sudah selesai. Server lokal yang dilaporkan pengguna pada 23 November 2026: `13.0.2-MariaDB` (`Arch Linux`), hasil `SELECT VERSION(), @@version_comment;`.

Status per 23 November 2026: **pemetaan ORM 11 tabel sudah selesai**. `python -m app.checks.models.check_models` melaporkan kesebelas model COCOK dan tidak ada tabel tanpa model. Relasi ORM, termasuk tiga relasi audit transaksi dengan `foreign_keys=`, sudah ditulis; rinciannya ada di akhir bagian 19.

Dasar `Base` yang dipakai tetap sederhana dan valid untuk SQLAlchemy 2:

```python
from sqlalchemy.orm import DeclarativeBase


class Base(DeclarativeBase):
    pass
```

Tidak perlu menambah kolom ID atau audit umum ke `Base`. Tabel proyek mempunyai nama kunci dan kebutuhan audit berbeda, termasuk primary key gabungan.

Titik lanjut: bagian 18 nomor 10, yaitu schema (Pydantic) dan query/CRUD sesuai fitur yang diminta. Usulan fitur pertama adalah katalog publik yang hanya membaca data (produk berstatus `Dijual` beserta stok tersedia per toko aktif), karena tidak memerlukan login dan melewati semua lapisan: model, DAO, schema, API, lalu frontend. Sebelum menulis endpoint, periksa framework HTTP yang benar-benar terpasang di `requirements.in`/`requirements.txt` dan `app/main.py`; framework itu belum tercatat di dokumen ini. Fitur transaksi penjualan menunggu keputusan aturan poin, kombinasi promo, dan stok disisihkan (bagian 16).

Riwayat layanan database:

- Aiven pernah dipakai dan koneksinya pernah berhasil dengan TLS. Itu bukan konfigurasi lokal yang sedang dikerjakan.
- Pengguna menerima pemberitahuan penghentian paket gratis Aiven for MySQL dengan tanggal akhir layanan 21 Desember 2026. Pengguna tidak bersedia membayar dan kemudian mencoba layanan lain. Jika kembali membahas layanan itu, verifikasi ketentuan terbaru dan pisahkan dari konfigurasi lokal.
- Percobaan Filess.io memakai MySQL 8.0.29 dan Workbench mengalami macet. Penyebabnya belum dibuktikan. Jangan menyebutnya sebagai database aktif atau menganggap versi tersebut rekomendasi terbaru.
- Keputusan terbaru adalah melanjutkan dengan database lokal. Migrasi PostgreSQL, pembelian layanan, maupun deployment cloud belum menjadi keputusan proyek.

Saat melanjutkan sesi, utamakan tugas terbaru pengguna. Jangan menjalankan ulang pembuatan 11 tabel hanya karena pengerjaan ORM baru dimulai.

## 1. Ringkasan wajib

Kidz Station adalah proyek akhir mata kuliah Basis Data untuk toko mainan. Pengembang utama adalah mahasiswa Ilmu Komputer yang sedang belajar menerapkan Python pada backend, ORM, API, dan database.

Keputusan yang harus dipertahankan:

- Penjualan dilakukan langsung di toko fisik.
- Website pelanggan adalah katalog dan pemeriksa ketersediaan stok per toko, tanpa login pelanggan.
- Tidak ada pendaftaran pelanggan di website, keranjang, checkout, pembayaran online, pengiriman, atau pesanan online.
- Portal internal memerlukan login dan memiliki tiga peran: Owner, Pegawai toko, dan Staf persediaan.
- Kedua bagian dapat memakai satu frontend dengan rute berbeda, satu backend, dan satu database. Jangan membuat dua aplikasi terpisah jika struktur repo tidak membutuhkannya.
- Frontend yang dituju menggunakan React dengan JavaScript (`.js`/`.jsx`) dan Vite. Periksa manifest serta implementasi aktual; jangan mengalihkannya ke TypeScript atau Next.js tanpa kebutuhan yang disepakati.
- Backend menggunakan Python, SQLAlchemy 2 sinkron, PyMySQL, serta Pydantic dan Pydantic Settings. Cocokkan versi terpasang dan framework HTTP dengan manifest; jangan menganggap saran sebagai dependency yang sudah terpasang.
- Database target adalah MySQL lokal, bernama `kidz_station`. Koneksi backend sudah berhasil. Server lokal pengguna saat ini adalah MariaDB `13.0.2` (Arch Linux), yang kompatibel dengan MySQL; perhatikan perbedaan kecil seperti pesan error dan tampilan tipe `int(11)`.
- Skema acuan berisi 11 tabel dalam `kidz_station_final_notion.sql`, revisi 22 November 2026 (sebelumnya 15 November 2026). Nama tabel pengguna operasional adalah `pengguna_internal`.
- Data member tetap diperlukan untuk transaksi di toko meskipun pelanggan tidak memiliki akun web.
- Pertahankan identitas visual Kidz Station dan jadikan frame Figma yang disepakati sebagai referensi frontend.
- Periksa kondisi repo sebelum bekerja. Jangan menganggap prototipe, saran, atau kode dalam percakapan sudah menjadi implementasi.
- Bantu pengguna belajar backend secara bertahap. Jangan langsung membangun seluruh backend ketika tugasnya hanya menjelaskan `Base`, session, atau satu model.

## 2. Cara menggunakan konteks dan menangani perbedaan

1. Baca tugas terbaru pengguna, file ini, README, instruksi lokal yang relevan, serta file sumber yang terkait.
2. Bedakan **kebutuhan yang dituju** dari **keadaan yang ditemukan**. Kode lama bisa belum mengikuti revisi; dokumentasi lama juga bisa tertinggal.
3. Gunakan SQL revisi, migrasi yang ada, dan inspeksi skema untuk mengetahui struktur aktual. `SHOW CREATE TABLE` menjelaskan keadaan database; SQL revisi menjelaskan target rancangan. Jika berbeda, catat keduanya sebelum mengubah data atau struktur.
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
- Untuk setiap tahap backend, jelaskan fungsi file, hubungannya dengan file lain, kode yang diperlukan, cara menjalankan, serta hasil yang diharapkan. Bedakan hasil yang diharapkan dari hasil yang benar-benar diperoleh.
- Saat diminta setup saja, siapkan fondasi dalam lingkup yang diminta tanpa mengisi semua fitur bisnis. Ketika pengguna melanjutkan ke implementasi, lanjutkan tahap terkait; instruksi setup lama bukan larangan permanen menulis kode.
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
- `backend/app/core/config.py`
- `backend/app/core/database.py`
- `backend/app/core/check_database.py` (dipindah ke `backend/app/checks/core/` pada 24 November 2026)
- `backend/app/models/`
- `backend/app/models/base.py`
- `backend/app/repositories/` (diganti `backend/app/dao/` pada 24 November 2026)
- `backend/app/schemas/`
- `backend/app/services/`
- `backend/app/main.py`
- `backend/tests/`
- `backend/scripts/`
- `backend/requirements.in`
- `backend/requirements.txt`

Itu adalah konteks historis, bukan perintah memindahkan repo agar sama persis.

Repository yang pernah digunakan: `https://github.com/PyAde/kidz_station`. Direktori Linux pengguna yang pernah ditampilkan: `/home/pyade/Dokumen/Kidz_Station/kdz_station`. Temukan root aktual dengan `git rev-parse --show-toplevel`; jangan mengasumsikan direktori tersebut ada di lingkungan asisten.

Sejak 24 November 2026, semua skrip pengecekan berada di `app/checks/<lapisan>/`, bukan lagi di `app/core/`. `app/core/` hanya berisi kode inti: `config.py`, `database.py`, `telepon.py`, dan nanti `keamanan.py`. Subfolder `app/checks/` mencerminkan lapisan yang diuji: `core/` untuk koneksi atau fungsi inti, `models/` untuk model ORM, `dao/` untuk fungsi DAO, `schemas/` untuk schema Pydantic, dan `services/` untuk fungsi service. Tentukan subfolder dari lapisan yang benar-benar diuji, bukan hanya dari nama file. **Skrip pengecekan baru diletakkan di `app/checks/<lapisan>/`, bukan di `app/core/`.** Setiap subfolder memiliki `__init__.py`. Jalankan dari `backend`, misalnya `python -m app.checks.core.check_database`. Jangan memakai `python -m scripts.check_database` jika modulnya tidak berada di sana. File `.gitkeep` hanya mempertahankan folder kosong di Git, bukan pengganti implementasi modul.

## 5. Website publik

Fitur yang dituju:

- Halaman awal dengan identitas toko mainan.
- Katalog dan pencarian/filter produk sesuai data yang tersedia.
- Detail produk: nama, merek, kategori, harga, rentang usia, dan informasi produk yang relevan.
- Ketersediaan produk per toko.
- Daftar lokasi dan detail toko aktif.

Aturan data dan tampilan:

- Katalog penjualan menampilkan produk berstatus `Dijual` sesuai SQL revisi.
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

File acuan terbaru yang telah ditinjau: `kidz_station_final_notion.sql`, revisi 22 November 2026 (sebelumnya 15 November 2026). Revisi 22 November hanya mengubah `pelanggan.no_telepon` menjadi wajib dan unik (lihat bagian 7.1 dan 10). Nama database pada file tersebut adalah `kidz_station`. Jangan kembali memakai `kidz_station_revisi_11_tabel.sql` atau skema 8 tabel sebagai acuan utama tanpa memeriksa isinya.

File revisi berisi 11 tabel, 87 kolom, 15 foreign key, 34 CHECK, dan 9 UNIQUE (di luar PK). Seluruh tabel memakai InnoDB; charset/collation mengikuti bawaan database. Ini skrip pembuatan struktur pada database yang belum memiliki tabel tersebut, bukan migrasi atau backup data. Jangan menjalankannya ulang pada database terisi. Jumlah 11 tabel saja belum membuktikan seluruh kolom dan constraint sudah sama.

| Tabel | PK | Hubungan/keterangan utama |
| --- | --- | --- |
| `rentang_usia` | `id_rentang_usia` | `usia_awal`, `usia_akhir`; dipakai produk. |
| `produk` | `id_produk` | FK rentang usia; SKU unik; kategori berupa atribut. |
| `lokasi` | `id_lokasi` | Kode unik; jenis toko/gudang; identitas dan alamat. |
| `pelanggan` | `id_pelanggan` | Data member; nomor member dan nomor telepon unik. |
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
- Status produk `Dijual` dan `Tidak Dijual`, termasuk spasi pada nilai kedua.
- `lokasi.jenis_lokasi` memakai `Toko` dan `Gudang`, dengan default `Toko`.
- `rentang_usia.batas_akhir_umur`, bukan `batas_akhir_kunci`.
- `persediaan.batas_stok_minimum`, bukan `batas_stok_rendah`.
- `promo.jenis_diskon` bertipe `VARCHAR(20)` dan bernilai `persen` atau `nominal`.
- `status_penggunaan_poin`, bukan `keputusan_poin`.
- `updated_by` dan `updated_at`, bukan `update_by` dan `update_at`.
- Tidak ada lagi `asal_transaksi` atau `penjualan_online` pada skema acuan.
- Tidak ada tabel status member atau tabel pembayaran gabungan pada skema acuan.
- Akun internal menggunakan `nama_login` dan `password_hash`. Kolom `akun_database` dari pembahasan lama tidak ada pada skema revisi ini.
- `transaksi_promo` sudah menjadi tabel penghubung promo. Jangan membuat tabel “detail promo” baru dengan fungsi identik.

Jangan menambah tabel hanya untuk mengejar normalisasi atau jumlah tertentu tanpa masalah data yang konkret. Jika perubahan skema memang diperlukan, jelaskan dampaknya pada SQL, ORM, API, data lama, diagram, dan laporan.

### 7.1. Daftar kolom untuk pemeriksaan pemetaan ORM

Daftar ini membantu pemeriksaan; tipe, panjang, nullable, index, default, CHECK, dan ekspresi lengkap tetap mengikuti SQL serta hasil inspeksi database.

| Tabel | Kolom |
| --- | --- |
| `rentang_usia` | `id_rentang_usia`, `usia_awal`, `usia_akhir`, `batas_akhir_umur` |
| `produk` | `id_produk`, `nama_kategori`, `id_rentang_usia`, `sku`, `nama_produk`, `merek`, `jenis_kelamin_sasaran`, `harga_jual`, `status_produk` |
| `lokasi` | `id_lokasi`, `kode_lokasi`, `nama_lokasi`, `jenis_lokasi`, `alamat_lokasi`, `no_telepon`, `aktif` |
| `pelanggan` | `id_pelanggan`, `nomor_member`, `nama_pelanggan`, `no_telepon`, `tanggal_lahir`, `tanggal_daftar`, `status_member`, `saldo_poin` |
| `pengguna_internal` | `id_pengguna`, `nama_lengkap`, `jabatan`, `status_jabatan`, `nama_login`, `password_hash`, `peran_akses`, `id_lokasi` |
| `persediaan` | `id_persediaan`, `id_lokasi`, `id_produk`, `kode_rak`, `stok_total`, `stok_disisihkan`, `batas_stok_minimum`, `biaya_rata_rata`, `diperbarui_oleh`, `diperbarui_pada` |
| `promo` | `id_promo`, `nama_promo`, `jenis_diskon`, `nilai_diskon` |
| `metode_pembayaran` | `id_metode_pembayaran`, `nama_metode` |
| `transaksi` | `id_transaksi`, `nomor_nota`, `tanggal_transaksi`, `id_lokasi`, `id_pelanggan`, `status_transaksi`, `created_by`, `created_at`, `updated_by`, `updated_at`, `deleted_by`, `deleted_at`, `poin_ditawarkan`, `status_penggunaan_poin`, `dikonfirmasi_pada`, `saldo_poin_sebelum`, `poin_digunakan`, `poin_diperoleh`, `saldo_poin_sesudah`, `potongan_poin`, `id_metode_pembayaran`, `tanggal_pembayaran`, `jumlah_pembayaran`, `referensi_pembayaran` |
| `detail_transaksi` | `id_transaksi`, `no_baris`, `id_persediaan`, `jumlah`, `harga_satuan`, `usia_pengguna`, `biaya_per_produk`, `potongan_per_produk` |
| `transaksi_promo` | `id_transaksi`, `id_promo`, `nominal_potongan` |

Pemetaan penting:

- `usia_akhir` boleh NULL untuk rentang tanpa batas akhir. `batas_akhir_umur` adalah generated column tersimpan, dengan ekspresi `COALESCE(CAST(usia_akhir AS CHAR(10)), 'tidak ada')`. Database yang menghitungnya; jangan mengirim kolom itu sebagai input INSERT/UPDATE.
- Unik rentang usia adalah `(usia_awal, batas_akhir_umur)`, bukan hanya pasangan dengan kolom nullable tanpa memperhatikan perilaku NULL.
- Nilai uang memakai `DECIMAL(12,2)`; biaya rata-rata dan biaya per produk memakai `DECIMAL(14,4)`. Gunakan `Decimal` di Python.
- `persediaan.diperbarui_oleh` wajib dan merujuk `pengguna_internal.id_pengguna`. `diperbarui_pada` adalah TIMESTAMP dengan default serta `ON UPDATE CURRENT_TIMESTAMP` di server.
- Pada `transaksi`, `tanggal_transaksi` dan `created_at` mempunyai default waktu server. `updated_*` serta `deleted_*` awalnya NULL dan diisi berpasangan; jangan memberikan waktu pembaruan saat pembuatan tanpa pelaku yang sesuai.
- Tabel pelanggan menyimpan member; `transaksi.id_pelanggan` boleh NULL untuk pembeli nonmember.
- `pelanggan.no_telepon` adalah `VARCHAR(20) NOT NULL` dengan `UNIQUE KEY uq_pelanggan_telepon`. Format simpan adalah angka saja yang diawali 08, misalnya `081234567890`. Format ini dirapikan dan diperiksa aplikasi lewat `app/core/telepon.py` (`normalisasi_telepon`), bukan lewat CHECK database, sehingga jumlah CHECK tetap 34. Normalisasikan masukan sebelum INSERT, UPDATE, dan pencarian member. `lokasi.no_telepon` tidak ikut berubah dan tetap boleh NULL.
- Belum ada kolom foto produk, koordinat peta, atau jam buka pada SQL acuan. Tentukan sumber data dengan jelas, jangan mengaku kolom tersebut sudah ada.
- Data aktual mungkin berasal dari skrip lama. Jika inspeksi menemukan perbedaan, laporkan nama/tabel yang berbeda lalu lakukan perubahan yang memang diminta; jangan diam-diam mengganti sumber acuan atau menghapus data.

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
- Relasi “mencatat” pada ERD Chen dapat dipetakan ke `created_by`. Jangan menambah `id_pengguna` kedua di transaksi dengan arti yang sama. Jika benar-benar diperlukan kasir penanggung jawab yang berbeda dari pembuat data, tetapkan kebutuhan itu terlebih dahulu.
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

CHECK SQL belum menjamin lokasi transaksi bertipe `Toko`, kesamaan lokasi persediaan dengan nota, keberadaan minimal satu detail, kecukupan pembayaran, atau kesesuaian total diskon dan saldo poin. Implementasikan aturan tersebut di service secara konsisten. Jangan mengklaim FK biasa sudah memaksa aturan lintas tabel atau menambah trigger tanpa kebutuhan yang dibahas.

## 9. Persediaan dan audit

Definisi:

- `stok_total`: seluruh unit pada satu baris persediaan (produk, lokasi, rak).
- `stok_disisihkan`: bagian dari total yang tidak tersedia untuk dijual.
- Stok tersedia: `stok_total - stok_disisihkan`.
- `batas_stok_minimum`: ambang peringatan per baris persediaan, bukan jumlah stok yang otomatis dipotong. Kondisi menipis pada acuan saat ini adalah stok tersedia `<= batas_stok_minimum`.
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

- Tabel `pelanggan` pada skema acuan adalah data member; nomor member, nomor telepon, dan tanggal daftar wajib. Nomor member dan nomor telepon masing-masing unik.
- Kasir dapat mencari member berdasarkan nomor telepon atau nomor member, karena member bisa lupa nomor membernya (keputusan 22 November 2026, Opsi B). Keduanya hanya mengidentifikasi member, bukan bukti kepemilikan; jangan menyebutnya sebagai verifikasi identitas.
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

### 11.1. Tanggung jawab setiap lapisan

| Lokasi | Tanggung jawab |
| --- | --- |
| `app/core/config.py` | Membaca dan memvalidasi konfigurasi lingkungan. |
| `app/core/database.py` | Membuat Engine dan mengatur koneksi/pool/TLS. |
| `app/core/session.py` | Usulan lokasi pengelolaan Session/dependency; periksa apakah repo sudah mempunyai padanannya. |
| `app/checks/` | Skrip pengecekan manual (`python -m app.checks.<lapisan>.check_...`), dikelompokkan per lapisan yang diuji: `core/`, `models/`, `dao/`, `schemas/`, `services/`. Bukan bagian aplikasi; `app/main.py` tidak mengimpornya. Contoh: `app/checks/core/check_database.py` memeriksa koneksi, database aktif, jumlah tabel, dan status TLS. |
| `app/models/base.py` | Satu `DeclarativeBase` yang dipakai seluruh model. |
| `app/models/` | Pemetaan tabel, kolom, kunci, constraint, dan relasi ORM. |
| `app/schemas/` | Validasi input/output; memilih field yang boleh ditulis dan dikirim. |
| `app/dao/` | Query dan akses data (Data Access Object), tanpa mengambil alih transaksi bisnis service. Menggantikan `app/repositories/` sejak 24 November 2026; perannya sama. |
| `app/services/` | Aturan bisnis, validasi lintas tabel, dan batas transaksi database. |
| `app/api/` | Endpoint, dependency login/izin, dan penerjemahan hasil/error ke HTTP. |
| `app/main.py` | Entry point aplikasi sesuai framework yang benar-benar digunakan. |

Contoh alur tanggung jawab: endpoint menerima permintaan, schema memvalidasi bentuk input, service memeriksa aturan bisnis, DAO mengakses data melalui Session dan model, lalu hasil disaring dengan schema respons. Jangan membuat lapisan kosong yang tidak diperlukan hanya agar semua nama folder terpakai.

### 11.2. Engine dan Session

- Pertahankan SQLAlchemy sinkron dengan PyMySQL. Jangan mengganti ke driver/sesi asinkron tanpa alasan yang disepakati.
- Engine mengelola koneksi dan pool; Session menjadi unit kerja ORM. Engine dapat digunakan ulang, tetapi jangan membagikan satu Session global untuk semua request.
- Session dibuka untuk satu lingkup pekerjaan/request dan selalu ditutup. Service mengatur commit/rollback untuk operasi bisnis yang utuh.
- DAO tidak boleh commit sendiri jika service perlu menggabungkan transaksi, detail, stok, promo, dan poin secara atomik.
- Penutupan Session tidak berarti perubahan otomatis tersimpan. Jelaskan perbedaan `flush`, `commit`, `rollback`, dan `close` saat pengguna sampai pada tahap itu.
- Jika memakai HTTP async dengan akses database sinkron, ikuti pola eksekusi framework yang sesuai; jangan menaruh operasi sinkron yang memblokir secara sembarang di event loop.

Pola minimal berikut merupakan usulan, bukan klaim bahwa file tersebut sudah dibuat. Sesuaikan dengan pola session yang telah ada:

```python
from collections.abc import Generator

from sqlalchemy.orm import Session

from app.core.database import get_engine


def get_db() -> Generator[Session, None, None]:
    with Session(get_engine()) as session:
        yield session
```

Pola ini tidak melakukan commit otomatis. Untuk penggunaan sebagai dependency request, sesuaikan dengan framework aktual. Jangan membuat dua konfigurasi session yang saling bertentangan.

### 11.3. Aturan pemetaan ORM

- Gunakan satu `Base` dari `app.models.base`. `pass` pada kelas Base sudah cukup untuk tahap ini; jangan memaksakan mixin ID/audit pada semua tabel.
- Gunakan pola SQLAlchemy 2 seperti `Mapped` dan `mapped_column` setelah memeriksa versi terpasang. Nama kelas boleh berbentuk `RentangUsia`, sedangkan `__tablename__` tetap `rentang_usia`.
- Cocokkan nama, panjang, presisi, nullable, autoincrement, PK, FK, index, UNIQUE, CHECK, dan default dengan DDL aktual. Jangan memperkenalkan ENUM atau batasan baru yang tidak ada hanya karena lebih mudah di Python.
- Petakan `batas_akhir_umur` sebagai kolom hasil komputasi server, misalnya melalui `Computed` dengan ekspresi dan sifat STORED yang sama. Jangan membuat setter atau field input biasa untuk kolom ini. Cocokkan nullable hasil inspeksi; jangan menebaknya dari contoh nilai.
- `default` di Python berbeda dari `server_default`. `onupdate` ORM juga tidak otomatis berarti DDL MySQL mempunyai `ON UPDATE CURRENT_TIMESTAMP`. Pertahankan dan periksa perilaku server pada `persediaan.diperbarui_pada`.
- Gunakan tipe Python `Decimal` untuk DECIMAL, `date` untuk DATE, dan `datetime` untuk DATETIME/TIMESTAMP. Jangan memakai float untuk perhitungan uang.
- Untuk kolom opsional, selaraskan anotasi `| None` dan `nullable=True` dengan SQL; jangan mengubah kolom nullable menjadi wajib demi menghilangkan peringatan type checker.
- Petakan seluruh bagian PK gabungan pada `detail_transaksi` dan `transaksi_promo`; jangan menambah ID tunggal tanpa revisi skema yang nyata.
- Definisikan `foreign_keys` secara eksplisit pada relasi pembuat, pengubah, dan penghapus transaksi yang merujuk tabel pengguna sama. `back_populates` dan nama relasi harus konsisten.
- `transaksi_promo` menyimpan `nominal_potongan`; petakan sebagai association object atau pola lain yang mempertahankan atribut itu. Jangan menghilangkan nilainya dengan relasi many-to-many sederhana.
- DDL revisi tidak menetapkan `ON DELETE CASCADE`. Jangan menambahkan cascade penghapusan atau `delete-orphan` pada ORM tanpa menilai dampaknya pada nota, persediaan, dan histori.
- Pastikan semua model yang dibutuhkan terdaftar/diimpor sebelum memeriksa metadata atau menjalankan query berelasi; hindari circular import dengan pola yang sederhana.
- Database sudah mempunyai tabel. Pemetaan ORM tidak membutuhkan `Base.metadata.create_all()` atau `drop_all()`. Jangan menjalankannya otomatis pada startup atau menganggap `create_all()` sebagai migrasi untuk mengubah tabel yang sudah ada.

Urutan belajar yang disarankan: Base dan Session, `RentangUsia`, `Produk`, master terkait lain, persediaan, transaksi, lalu tabel detail/penghubung. Urutan dapat mengikuti kebutuhan fitur, tetapi FK dan dependensi harus lengkap ketika model dipakai. Mulai dari query baca sederhana sebelum menulis CRUD.

### 11.4. API dan query

- Hindari interpolasi string untuk SQL; gunakan parameter binding atau ORM.
- Pisahkan schema input, respons publik, dan respons internal. Jangan membolehkan klien mengisi actor audit, saldo akhir, atau total yang seharusnya dihitung server.
- Tangani data tidak ditemukan, input tidak valid, konflik, autentikasi, dan penolakan izin secara konsisten. Jangan membocorkan stack trace atau detail koneksi kepada klien.
- Gunakan pagination untuk daftar besar. Periksa duplikasi hasil dan N+1 pada endpoint yang memang terkait.
- Jangan menjumlahkan nilai penjualan dari join detail dan promo yang menggandakan baris. Gunakan agregasi terpisah atau strategi query yang tepat.
- Laporan penjualan menjelaskan status dan rentang tanggal yang dipakai; draft bukan penjualan selesai.
- Data simulasi harus ditandai. Dashboard yang menampilkan angka statis belum merupakan integrasi database.

## 12. Konfigurasi, dependency, dan perubahan skema

### 12.1. Konfigurasi lokal yang dituju

Gunakan `backend/.env` lokal dan `backend/.env.example` berisi placeholder. Periksa nama field yang benar-benar dibaca `Settings` sebelum mengubahnya.

```dotenv
# Contoh saja. Isi user/password dan port sesuai server lokal.
DB_HOST=127.0.0.1
DB_PORT=3306
DB_USER=GANTI_DENGAN_USER_LOKAL
DB_PASSWORD="GANTI_DENGAN_PASSWORD_LOKAL"
DB_NAME=kidz_station
DB_TLS=false
DB_POOL_SIZE=2
DB_MAX_OVERFLOW=0
CORS_ORIGINS='["http://localhost:5173","http://127.0.0.1:5173"]'
```

Port 3306 dan origin 5173 adalah nilai contoh yang lazim, bukan bukti konfigurasi server/dev server pengguna. Sesuaikan dengan Workbench, manifest, dan proses yang berjalan. Jangan mengisi password tebakan atau mengganti password server hanya untuk menyesuaikan contoh.

- Konfigurasi Python memakai field `db_host`, `db_port`, `db_user`, `db_password`, `db_name`, `db_tls`, `db_pool_size`, dan `db_max_overflow`. Password dibaca sebagai `SecretStr` dan hanya dibuka ketika diperlukan untuk koneksi.
- Jalur `.env` disusun relatif terhadap `BACKEND_DIR`, bukan bergantung pada direktori terminal. Pola yang sudah dibahas: `BACKEND_DIR = Path(__file__).resolve().parents[2]` di `app/core/config.py`.
- Gunakan validasi konfigurasi, misalnya port 1–65535 dan nama koneksi tidak kosong. Jangan memberi default palsu pada kredensial wajib hanya untuk menghilangkan error type checker.
- `get_settings()` dan `get_engine()` menggunakan cache. Setelah mengubah `.env`, mulai ulang proses terkait atau bersihkan cache secara terkontrol dalam tes. Environment variable proses dapat mengalahkan nilai `.env`.
- Field wajib `BaseSettings` dapat diisi dari environment walaupun konstruktor terlihat tanpa argumen bagi type checker. Periksa diagnostic dan konfigurasi Pydantic yang sesuai sebelum menambah `type: ignore`; jangan menutupi error nama field atau konfigurasi.
- `DATABASE_URL`, `DATABASE_TLS`, dan `AIVEN_CA_CERT` berupa isi PEM adalah pola konfigurasi lama. Jangan menyalinnya bersamaan dengan pola `DB_*` tanpa dukungan eksplisit di kode. Pilih satu sumber konfigurasi yang konsisten.

### 12.2. Koneksi, TLS, dan sertifikat

- Driver yang benar adalah `mysql+pymysql`. Gunakan `URL.create` dengan `port` berupa integer dan `database=settings.db_name`; jangan mengisi nama database pada parameter port.
- Pada `URL.create`, password diberikan sebagai nilai asli dari `SecretStr`, tanpa percent-encoding manual. Percent-encoding diperlukan jika merangkai URL string secara manual; jangan mengodekan dua kali.
- Parameter koneksi `charset=utf8mb4` dapat tetap dipakai. Permintaan DDL tanpa deklarasi charset berulang tidak berarti parameter koneksi ini dihapus.
- Gunakan pool kecil yang sesuai kebutuhan, `pool_pre_ping`, recycle, dan timeout yang masuk akal. Periksa ejaan parameter driver, termasuk `write_timeout`.
- `DB_TLS=false` hanya untuk koneksi lokal yang sedang digunakan. Jika jalur non-TLS diimplementasikan dengan PyMySQL, buat pengaturannya eksplisit, misalnya `ssl_disabled=True`; jangan menjadikan ini solusi kegagalan TLS di layanan publik.
- Default konfigurasi TLS sebaiknya tetap aman, misalnya `db_tls=True`, lalu dinonaktifkan secara eksplisit melalui `.env` lokal. Jangan mengubah default keamanan global hanya karena pengembangan lokal tidak memakai TLS.
- Jika `DB_TLS=true`, gunakan verifikasi sertifikat dan identitas server. Untuk pola sertifikat berbasis file, `db_ca_cert` adalah `Path` ke berkas CA, misalnya `certs/ca.pem`, bukan teks PEM.
- Jalur CA relatif diselesaikan terhadap `BACKEND_DIR`. Pemeriksaan keberadaan CA dan pembuatan konteks SSL hanya dilakukan pada cabang TLS aktif. Koneksi lokal non-TLS tidak perlu dipaksa mempunyai sertifikat Aiven.
- Jangan memakai `CERT_NONE`, mematikan pemeriksaan hostname, atau mengunggah rahasia untuk memperbaiki error koneksi.
- User/password database adalah akun server MySQL. Itu berbeda dari akun login aplikasi dalam `pengguna_internal`. Buat akun aplikasi dengan hak sesuai kebutuhan saat tahap tersebut diperlukan; jangan mengasumsikan aplikasi harus memakai root.
- Keberadaan MySQL Workbench tidak membuktikan MySQL Server sudah berjalan atau menjelaskan versinya. Periksa server yang benar-benar terhubung.

### 12.3. Dependency dan perubahan lingkungan

- Pertahankan virtual environment backend. Gunakan interpreter aktif yang benar ketika menjalankan modul dan memasang dependency; jangan memasang paket ke Python sistem secara tidak sengaja.
- Periksa `requirements.in` dan `requirements.txt` serta cara penguncian versi yang sudah digunakan. Jika ekstra `PyMySQL[rsa]` diperlukan untuk autentikasi server, tambahkan melalui manifest yang benar; jangan menganggapnya sudah terpasang hanya karena pernah disarankan.
- Jangan menambahkan dependency frontend/backend yang tidak diperlukan. Pertahankan package manager dan lockfile repo; jangan mencampur npm/pnpm/yarn secara sembarang.
- Docker bersifat opsional, bukan prasyarat baru. Jika dipakai, pertahankan data melalui volume, gunakan port yang sesuai, dan batasi eksposur lokal. Jangan menghapus volume atau memakai ulang direktori data dengan versi server yang tidak kompatibel.
- Jangan menampilkan `.env`, URL berkredensial, token, atau password di log maupun laporan. `.env.example` boleh masuk Git jika hanya berisi placeholder; `.env` dan private key tidak boleh.
- `.gitignore` memang boleh dan perlu disimpan di repo. Atur pengecualian `.env.example`; menambahkan ignore tidak otomatis menghapus rahasia yang sudah pernah terlacak.
- Untuk perubahan skema, gunakan mekanisme migrasi repo atau susun perubahan SQL bertahap yang dapat diperiksa. Jangan menjalankan `DROP DATABASE`, `drop_all()`, mengosongkan tabel, atau migrasi destruktif sebagai bagian setup/ORM biasa.
- Database lokal cukup untuk belajar dan demo lokal. Website publik yang di-deploy memerlukan jalur backend ke database yang benar-benar dapat diakses. Mengunggah frontend saja tidak membuat MySQL lokal tersedia bagi server lain.
- Jangan membuat layanan cloud, membuka akses database ke internet, membeli paket, atau melakukan deployment tanpa tugas yang mengarah ke tindakan tersebut. Pengguna saat ini memilih solusi tanpa biaya.

## 13. Frontend dan arah visual

Tujuan visual: toko mainan yang memiliki ciri khas, menarik bagi anak-anak, remaja, serta orang tua, dan tetap nyaman digunakan.

- Ikuti frame Figma yang dipilih, bukan tampilan landing page generik.
- Identitas visual yang diminta dipertahankan: Gundam RX-78, Megazord, dan Nissan Skyline R34.
- Ikuti versi terbaru frame: identitas biru, biru tua untuk teks, dan latar terang. Permintaan terbaru mengganti latar kuning besar pada bagian kategori perlu diikuti sesuai warna yang dipilih di repo/desain. Jangan mengembalikan warna panel lama sebagai aturan wajib atau mengganti seluruh palet tanpa tugas.
- Pertahankan detail identitas seperti aksen garis bawah logo jika masih ada pada frame terpilih. Permintaan mengubah satu latar bukan izin mengganti semua aksen.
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

### 13.1. Aset dan visual 3D

Pengguna ingin aset yang ada di Figma dapat diterapkan pada website hasil deploy, terutama kepala RX-78 yang interaktif dan peta Bali. Kesamaan visual dan perilaku menjadi bagian kebutuhan, bukan sekadar screenshot dekoratif.

- Inventarisasi aset dan kode yang benar-benar tersedia sebelum membuat ulang. Periksa folder aset, source Code Layer, serta dokumentasi seperti `ASSETS_GUIDE.md` dan manifest jika ada.
- Code Layer pernah memperlihatkan berkas seperti `geometry.js`, `motion.js`, `renderer.js`, `stores.js`, dan `webgl.js`. Ini petunjuk historis; periksa keberadaan dan dependensinya di repo, jangan menganggap semua sudah diunduh.
- Model bisa dibuat secara prosedural melalui geometri/WebGL dan tidak harus berasal dari GLB. Jangan menjanjikan file GLB jika sumber aslinya tidak memiliki model tersebut.
- PNG/SVG ekspor Figma tidak otomatis menjadi objek 3D interaktif. Jika hanya gambar yang tersedia, jelaskan keterbatasan sumber dan rencanakan implementasi yang sesuai.
- Pertahankan bentuk, warna, pencahayaan, framing, dan interaksi yang relevan dari acuan. Jangan mengganti aset yang disepakati dengan placeholder atau gambar generatif tanpa kebutuhan.
- Peta harus membedakan visual dekoratif dari data lokasi nyata. Pastikan nama toko, penanda, dan tautan arah sesuai data yang tersedia; jangan mengarang alamat atau koordinat.
- Periksa path aset, lisensi/sumber, ukuran berkas, dan dependensi agar aset bekerja saat build serta deploy. Jangan memakai path file lokal milik satu komputer sebagai URL produksi.
- Sediakan fallback saat WebGL tidak tersedia, penanganan ukuran canvas, dan pilihan gerakan yang menghormati `prefers-reduced-motion`. Hindari render terus-menerus saat elemen tidak terlihat jika tidak diperlukan.
- Verifikasi hasil di browser pada ukuran desktop dan ponsel. Klaim “sesuai Figma” harus berdasarkan pemeriksaan visual dan interaksi yang benar-benar dilakukan.

Tailwind boleh digunakan jika sudah menjadi keputusan dan dependency proyek. Jangan menganggap React/Vite otomatis menyertakannya. Gunakan CSS/token/komponen yang ada sebelum menambah framework styling baru.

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
- Generated column rentang usia dihitung database dan tidak dikirim sebagai input biasa.
- Model dapat dibaca melalui Session pada MySQL yang digunakan; query yang berhasil tetapi kosong tetap dibedakan dari seed data yang belum dibuat.
- Default waktu dan audit persediaan berperilaku sesuai server, bukan hanya sesuai anotasi model.
- Tampilan publik/internal dapat dipakai pada ukuran komputer dan ponsel.
- Aset 3D/peta dapat dimuat dari hasil build, dengan fallback jika fitur grafis tidak tersedia.

Jalankan pemeriksaan yang memang tersedia: lint/typecheck/build, unit/integration test, dan pemeriksaan browser sesuai lingkup tugas. Temukan perintahnya dari repo; jangan mengarang nama script.

Tes SQL khusus MySQL sebaiknya dijalankan pada database tes MySQL yang sesuai. Jangan menganggap tes SQLite membuktikan perilaku CHECK, DECIMAL, generated column, dan locking MySQL.

Uji yang menulis data memakai database/fixture tes yang jelas. Jangan menambahkan data acak, mengubah saldo, atau memfinalisasi nota pada database pengguna hanya untuk membuat tes terlihat lulus. Untuk tahap awal ORM, pemeriksaan import, pemetaan, dan SELECT sederhana lebih tepat daripada langsung membuat seluruh alur transaksi.

Tugas selesai bila perubahan tersambung pada alur yang diminta, verifikasi relevan dijalankan, dan batas yang belum teruji dilaporkan. Jika database atau browser tidak tersedia, jangan mengklaim pengujian tersebut lulus.

## 15. Git, dokumentasi, dan penyerahan hasil

- Periksa diff dan status sebelum serta sesudah perubahan.
- Jangan membuang perubahan pengguna, melakukan reset/clean destruktif, atau force push.
- Jangan menghapus direktori `.git` untuk menyelesaikan masalah repository bersarang tanpa instruksi khusus.
- Jangan memasukkan `.venv`, file build, cache, password, token, atau sertifikat privat ke Git.
- Aset sumber, kode frontend/backend, SQL, manifest, lockfile, dan dokumentasi yang relevan boleh dilacak. Jangan mengabaikan seluruh folder aset hanya karena berisi file besar; periksa ukuran dan kebutuhan lebih dahulu.
- Commit, push, merge, dan deploy hanya jika diminta atau sudah jelas termasuk tugas yang diizinkan.
- Saat rebase/merge sedang berlangsung, periksa status dan selesaikan konflik sebelum operasi lain. Jangan memakai force push atau menghapus perubahan sebagai jalan pintas.
- Jika Git tidak menemukan editor seperti `vi`, gunakan editor yang tersedia atau konfigurasi satu perintah yang sesuai. Jangan menganggap detached HEAD sementara dalam rebase selalu berarti repository rusak.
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
| Server lokal | Versi sudah dilaporkan: `13.0.2-MariaDB` (Arch Linux). Port dan konfigurasi lain tetap mengikuti `.env` lokal; jangan menyimpan rahasianya di dokumen ini. |
| Kemajuan kode | Kesebelas model sudah ditulis dan COCOK (23 November 2026). Lokasi `get_db` (`app/models/session.py` atau `app/core/session.py`) dan isinya belum ditinjau. DAO baca untuk `lokasi`, `produk`, dan `rentang_usia` sudah dimulai di `app/dao/` (24 November 2026). Schema, service, dan endpoint belum dimulai. |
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
| Akses produksi | Target deployment dan cara backend mengakses database, jika pengguna kembali meminta website publik yang berjalan terus. |
| Ketentuan akademik | Kesesuaian 11 tabel dengan batas jumlah tabel pada lembar tugas; persetujuan pengecualian belum terkonfirmasi. |
| Framework HTTP | Framework API yang terpasang (misalnya FastAPI) belum diperiksa dari manifest dan `app/main.py`. |
| Diagram logis | Gambar 3.1 Laporan I (dan `docs/gambar/diagram_logis.png`) masih menulis `batas_stok_rendah` dan belum menandai `pelanggan.no_telepon` sebagai UQ. File sumber diagram perlu diperbaiki lalu gambarnya diganti. |

Cari jawaban di keputusan terbaru, kode, tes, atau dokumentasi proyek terlebih dahulu. Jika belum ada, ajukan pertanyaan yang spesifik hanya untuk fitur terkait. Jangan menahan pekerjaan independen.

Nama database `kidz_station`, kolom `batas_akhir_umur`, dan kolom `batas_stok_minimum` sudah menjadi acuan revisi saat ini. Jangan terus menanyakannya seolah belum pernah diputuskan. Yang perlu diperiksa adalah kesesuaian implementasi aktualnya.

## 17. Referensi dan status dokumen

- [Repository GitHub](https://github.com/PyAde/kidz_station).
- [Desain utama Figma](https://www.figma.com/design/C8iHjVcNehTlfPjPugqAW9/Kids_Station?node-id=152-3929).
- [Beranda interaktif RX-78 dan lokasi Bali](https://www.figma.com/design/C8iHjVcNehTlfPjPugqAW9/Kids_Station?node-id=362-3086).
- [Laporan I — perancangan basis data](https://docs.google.com/document/d/1UfKu-___f-DUgFv_8upYmPTu3zaeyuwfB55fiYlerlE/edit).
- [Laporan II — implementasi](https://docs.google.com/document/d/18XBrsM4GVx_4sIOpWpOaEndj5WR1e3piL7yGGP3Empo/edit), dibuat 23 November 2026 di Drive pengguna: cover, kata pengantar, dan kerangka Bab I–V dengan placeholder bertanda kurung siku. Kerangka disusun dari checklist Notion, bukan dari lembar tugas dosen. Placeholder bukan bukti hasil implementasi. Tautan template lama (`1wsGaATQ…`) tidak ditemukan saat diperiksa 23 November 2026.
- [Checklist proyek di Notion](https://app.notion.com/p/Checklist-Proyek-Basis-Data-Kidz-Station-3fba4cadaf1d8154b2a4dfdaaee61de7). Bagian "Sintaks Sql" sudah disamakan dengan SQL acuan revisi 22 November 2026; daftar checklist lama di atasnya dapat berbeda.
- SQL acuan: `kidz_station_final_notion.sql`, revisi 22 November 2026.
- Diagram fisik untuk dbdiagram.io: `kidz_station_dbdiagram.dbml`, mengikuti SQL acuan revisi 22 November 2026 dan menjadi sumber Gambar 3.2 Laporan I.
- Riwayat penjelasan: README rangkuman percakapan, jika disertakan di repo.

Tautan menunjukkan lokasi referensi, bukan jaminan asisten dapat mengaksesnya. Jangan mengubah dokumen/desain eksternal jika tugas hanya meminta penjelasan atau perubahan kode lokal. Jangan mengklaim seluruh laporan dan diagram sudah sinkron tanpa pemeriksaan langsung.

AGENTS.md ini menyimpan konteks dan aturan kerja. File ini tidak menjamin semua aplikasi AI memuatnya otomatis atau mengingatnya di luar sesi. Bila perlu, pengguna akan meminta model membacanya secara eksplisit.

Isi file ini boleh diperbarui untuk keputusan baru yang telah disepakati. Jangan menambah klaim fitur selesai, menghapus keputusan penting, atau mengubah ruang lingkup hanya untuk menyesuaikan preferensi model.

## 18. Urutan kerja saat melanjutkan backend

Gunakan urutan ini sebagai panduan, bukan perintah mengerjakan semua tahap dalam satu respons. Jika pengguna meminta belajar satu bagian, selesaikan bagian itu dengan penjelasan dan pemeriksaan yang sesuai.

1. **Periksa repo.** Baca instruksi, lihat status Git, manifest, SQL revisi, dan file backend terkait. Temukan apa yang sudah ada tanpa menimpa pekerjaan pengguna.
2. **Pastikan konfigurasi konsisten.** `config.py` membaca pengaturan lokal; `database.py` membuat Engine sesuai flag TLS. Jangan mencetak kredensial atau mengganti konfigurasi yang sudah bekerja tanpa alasan.
3. **Periksa koneksi bila relevan.** Jalankan `python -m app.checks.core.check_database` dari `backend` dengan interpreter virtual environment yang benar. Catat hasil aktual; jangan mengarang output.
4. **Periksa struktur yang akan dipetakan.** Gunakan SQL revisi dan `SHOW CREATE TABLE` untuk tabel yang sedang dikerjakan. Pemeriksaan baca tidak perlu membuat ulang database.
5. **Pertahankan satu Base.** Kelas `Base(DeclarativeBase)` sederhana sudah valid. Jangan menambahkan metadata atau mixin tanpa kebutuhan yang dijelaskan.
6. **Siapkan Session.** Pakai pola repo yang ada atau tambahkan pengelolaan Session minimal. Jelaskan bagaimana koneksi, Session, dan model saling berhubungan.
7. **Mulai dari `RentangUsia`.** Petakan PK, usia awal/akhir, generated column, UNIQUE, serta CHECK sesuai SQL. Jelaskan mengapa `usia_akhir` dapat NULL dan kolom hasil komputasi tidak diisi manual.
8. **Periksa query baca.** Baca data melalui Session tanpa mengubah schema/data. Hasil kosong berarti belum ada baris, bukan otomatis koneksi gagal.
9. **Lanjutkan model bertahap.** Mulai dari `Produk` dan relasi rentang usia, kemudian master lain, pengguna, persediaan, transaksi, detail, dan penghubung promo. Tuntaskan dependensi dan registrasi model sebelum menguji relasi.
10. **Tambahkan schema dan CRUD yang diminta.** Pisahkan validasi input, query, aturan bisnis, dan respons. Periksa constraint serta pengembalian error dengan data tes yang jelas.
11. **Bangun autentikasi dan batas lokasi.** Terapkan peran serta identitas audit sebelum membuka operasi internal kepada pengguna. Tombol pilihan role pada frontend bukan sumber kewenangan.
12. **Bangun finalisasi transaksi.** Setelah aturan bisnis terkait jelas, buat operasi atomik stok, poin, promo, dan pembayaran, lalu uji kegagalan, konkurensi, dan permintaan ulang.
13. **Hubungkan frontend.** Ganti mock pada fitur yang dikerjakan dengan API nyata, termasuk loading, kosong, error, serta pembatasan data publik/internal.
14. **Catat bukti implementasi.** Simpan perintah, hasil pengujian, screenshot, serta query penting yang benar-benar dijalankan untuk dokumentasi Laporan II.

Contoh pemeriksaan SQL baca, dijalankan pada koneksi yang benar jika diperlukan:

```sql
SELECT VERSION() AS versi_server, @@version_comment AS distribusi;
SELECT DATABASE() AS database_aktif;
SHOW TABLES FROM kidz_station;
SHOW CREATE TABLE kidz_station.rentang_usia;
```

Jangan menganggap pengguna sudah menyelesaikan tahap di atas hanya karena panduan ini mencantumkannya. Setelah satu tahap benar-benar selesai, catat kemajuan dan titik lanjut yang baru.

## 19. Konteks laporan dan ketentuan akademik

Proyek mempunyai dua laporan yang berbeda:

- **Laporan I:** analisis kebutuhan, perancangan ERD Chen, normalisasi, ERD logis, serta struktur fisik database. Normalisasi menjelaskan perubahan UNF, 1NF, 2NF, dan 3NF beserta kunci/dependensi yang relevan.
- **Laporan II:** implementasi database dan integrasi aplikasi, DDL, data uji, query, proses bisnis utama, pengujian, perbaikan, dan pembagian tugas sesuai ketentuan laporan.

ERD Chen menggambarkan entitas dan relasi konseptual. ERD logis menggambarkan tabel, atribut, PK/FK, dan kardinalitas. Diagram fisik/EER menunjukkan implementasi seperti tipe data, nullable, index, dan constraint. Tempatkan diagram sesuai pembahasannya dan alur laporan; jangan menyamakan ketiganya atau mengubah nomor gambar tanpa memeriksa dokumen aktual.

Tugas pengguna yang pernah dirumuskan: merancang ERD logis dan struktur basis data yang terdiri atas 11 tabel, termasuk atribut, hubungan, PK/FK, tipe data, nilai awal, serta constraint. Jangan mengatribusikan seluruh pekerjaan tim kepada satu anggota atau membuat bukti observasi yang tidak ada.

Ketentuan yang perlu diingat dari lembar tugas yang pernah ditinjau:

- Implementasi menggunakan MySQL. Migrasi ke PostgreSQL akan memengaruhi kesesuaian tugas dan bukan keputusan yang boleh diambil diam-diam.
- Lembar tugas menyebut minimal 6 dan maksimal 10 tabel, termasuk tabel penghubung. Rancangan proyek saat ini memiliki 11 tabel. Persetujuan pengecualian dari dosen belum terkonfirmasi; jangan mengklaim sudah memenuhi batas tersebut.
- Jangan menghapus atau menggabungkan tabel hanya untuk mengatasi selisih angka tanpa arahan dan analisis. Selisih ini tidak perlu menghentikan pekerjaan ORM yang telah diminta, tetapi perlu disampaikan ketika menilai kepatuhan laporan/tugas.
- Dokumentasi perlu menunjukkan implementasi serta query yang relevan, termasuk CRUD, SELECT/WHERE/ORDER BY/DISTINCT, agregasi, GROUP BY/HAVING, dan JOIN sesuai ketentuan tugas. Siapkan lima kebutuhan analisis yang benar-benar didukung data dan alur proyek.
- Bukti uji membedakan hasil yang diharapkan, hasil aktual, status, serta perbaikan dan uji ulang jika gagal. Sertakan pemeriksaan PK/FK/CHECK dan alur aplikasi yang relevan, bukan hanya screenshot tabel kosong.
- Demo yang menunjukkan koneksi database dan fitur utama diperlukan. Lembar tugas yang ditinjau tidak mewajibkan hosting cloud; database dan demo lokal tetap dapat dipakai sesuai arahan dosen.

Jika pengguna memberikan revisi tugas atau jawaban dosen yang lebih baru, gunakan ketentuan itu dan perbarui catatan ini. Jangan menyimpulkan setiap fitur harus sudah selesai hanya dari keberadaan template laporan, mockup, atau jumlah tabel.

Kemajuan ORM per 17 November 2026 (diverifikasi dengan `python -m app.checks.models.check_models`):

- `Base`, `RentangUsia`, `MetodePembayaran`, dan `Lokasi` sudah ditulis dan COCOK dengan database lokal.
- Skrip cek yang tersedia di `app/core/`: `check_database`, `check_rentang_usia`,
  `check_metode_pembayaran`, `check_lokasi`, `check_models`. (Catatan 24 November 2026: nama `check_lokasi` sekarang tidak ada lagi; pengecekan lokasi lewat DAO berada di `check_lokasi_dao`. Semua skrip cek sudah dipindah ke `app/checks/<lapisan>/`.)
- Tabel `lokasi` di database lokal sempat memakai struktur lama (`penjualan_online`,
  `ck_gudang_online`, `ck_lokasi_online`) dan sudah disesuaikan dengan SQL acuan lewat ALTER TABLE.
  Sebelas tabel lain sudah dicek jumlah kolom, CHECK, FK, dan UNIQUE-nya, dan semuanya sesuai acuan.
- `get_db` saat ini berada di `app/models/session.py` (bukan `app/core/`), sudah ditulis, tetapi belum ditinjau.
- Versi server lokal belum diperiksa. Tampilan `int(11)` dan `tinyint(4)` mengindikasikan MariaDB. (Diperbarui 23 November 2026: terkonfirmasi `13.0.2-MariaDB`.)

Pembaruan 22 November 2026:

Keputusan skema (Opsi B, disepakati pengguna):

- `pelanggan.no_telepon` menjadi `NOT NULL` dan unik (`uq_pelanggan_telepon`), dengan format angka diawali 08 yang dijaga aplikasi. Alasannya: kasir perlu dapat mencari member lewat nomor telepon karena member bisa lupa nomor membernya.
- SQL acuan, data dummy, file DBML, halaman Notion (bagian Sintaks SQL), dan Laporan I sudah diperbarui mengikuti keputusan ini. Laporan I juga diselaraskan untuk `batas_stok_minimum` dan nilai `'Toko'`/`'Gudang'`, dan Gambar 3.2 sudah diganti dengan diagram fisik baru.
- Database lokal yang sudah berisi tabel diubah lewat `kidz_station_migrasi_telepon_member.sql`, bukan dengan menjalankan ulang SQL acuan. Hasil `check_models` sudah menunjukkan database lokal memiliki `no_telepon NOT NULL` dan `uq_pelanggan_telepon`, sesuai acuan revisi 22 November.

Kemajuan ORM (hasil `python -m app.checks.models.check_models` yang dilaporkan pengguna):

- COCOK: `lokasi`, `metode_pembayaran`, `pengguna_internal`, `produk`, `promo`, `rentang_usia`.
- `pelanggan` sempat dilaporkan BEDA karena file model tertinggal (belum ada `tanggal_lahir`, `no_telepon` masih nullable, dan `uq_pelanggan_telepon` belum ada). Sudah diperbaiki dan COCOK pada 23 November 2026.
- `PenggunaInternal` memakai relasi `lokasi` ↔ `Lokasi.daftar_pengguna`. Skrip cek baca: `python -m app.checks.models.check_pengguna_internal`, yang tidak menampilkan `password_hash`.
- Saat itu belum ada model `persediaan`, `transaksi`, `detail_transaksi`, dan `transaksi_promo`; keempatnya selesai pada 23 November 2026.
- Koreksi: `persediaan` hanya mempunyai satu FK ke `pengguna_internal` (`diperbarui_oleh`), sehingga relasinya tidak memerlukan `foreign_keys=`. Yang memerlukannya adalah `transaksi`, karena `created_by`, `updated_by`, dan `deleted_by` merujuk tabel yang sama.

File dan skrip yang ditambahkan atau diperbarui:

- `app/core/telepon.py`: `normalisasi_telepon()` merapikan masukan seperti `0812-3456-7890` atau `+62 812 3456 7890` menjadi `081234567890` dan menolak format lain dengan `ValueError`. Jalankan `python -m app.core.telepon` untuk melihat contohnya.
- `app/checks/models/check_pelanggan.py` (dahulu `app/core/check_pelanggan.py`): membaca member lewat ORM dan menandai nomor telepon yang `OK`, `PERLU DIRAPIKAN`, atau `FORMAT SALAH`. Hanya membaca.
- `app/checks/models/check_promo.py` (opsional; dahulu `app/core/check_promo.py`): menampilkan isi tabel promo. Aturan promo sudah dijaga CHECK database, sehingga `check_models` sudah cukup untuk struktur.
- `kidz_station_data_dummy.sql`: 5 baris per tabel dengan nama orang fiktif (member Agus Santoso sampai Eko Prasetyo; pegawai Fajar Nugroho sampai Joko Susilo, login `fajar.owner`, `gita.tk01`, `hadi.tk01`, `indah.tk02`, `joko.gd01`). Nomor telepon member `081200000001` sampai `081200000005`. Semua data fiktif dan `password_hash` hanya penanda.
- `kidz_station_hapus_data_dummy.sql`: menghapus hanya baris data dummy di atas.
- `kidz_station_kosongkan_semua_data.sql`: menghapus semua baris di 11 tabel tanpa mengubah struktur, dalam satu transaksi, lalu opsional mengembalikan `AUTO_INCREMENT` ke 1. Hanya dijalankan atas permintaan eksplisit pengguna. Di MySQL Workbench, safe update mode (Error 1175) dimatikan sementara untuk sesi itu dengan `SET SQL_SAFE_UPDATES = 0;`, lalu dinyalakan lagi.

Pembaruan 23 November 2026 (diverifikasi dengan `python -m app.checks.models.check_models`):

- Server lokal: `SELECT VERSION(), @@version_comment` menghasilkan `13.0.2-MariaDB`, `Arch Linux`.
- `Transaksi` sudah ditulis di `app/models/transaksi.py` dan COCOK dengan database. Relasi: `lokasi`, `pelanggan`, `metode_pembayaran`, serta `pembuat`/`pengubah`/`penghapus` dengan `foreign_keys=` eksplisit. Sisi baliknya: `Lokasi.daftar_transaksi`, `Pelanggan.daftar_transaksi`, `MetodePembayaran.daftar_transaksi`, `PenggunaInternal.transaksi_dibuat`/`transaksi_diubah`/`transaksi_dihapus`.
- Model `Pelanggan` sudah diperbaiki (`no_telepon` NOT NULL, `tanggal_lahir`, `uq_pelanggan_telepon`) dan kini COCOK. Sembilan tabel COCOK; `persediaan` juga sudah ada modelnya.
- `Persediaan` memakai relasi `lokasi` ↔ `Lokasi.daftar_persediaan`, `produk` ↔ `Produk.daftar_persediaan`, dan `pengubah` ↔ `PenggunaInternal.persediaan_diperbarui`. `diperbarui_pada` dipetakan sebagai `TIMESTAMP` dengan `server_default=text("CURRENT_TIMESTAMP")` dan `server_onupdate=FetchedValue()`, sehingga waktunya tetap diisi server. Properti Python `stok_tersedia` menghitung `stok_total - stok_disisihkan` tanpa kolom baru.
- Pemeriksaan semua pasangan `back_populates`: `python -c "from sqlalchemy.orm import configure_mappers; import app.models; configure_mappers(); print('Semua relasi OK')"`.
- Skrip baca `python -m app.checks.models.check_transaksi`: menampilkan nota beserta lokasi, member, poin, pembayaran, dan audit, lalu memberi peringatan untuk aturan yang tidak dijaga CHECK (lokasi bukan Toko aktif, nonmember dengan angka poin).
- `DetailTransaksi` sudah ditulis di `app/models/detail_transaksi.py` (PK gabungan `id_transaksi, no_baris`, relasi `transaksi` ↔ `Transaksi.daftar_detail` dan `persediaan` ↔ `Persediaan.daftar_detail`) dan COCOK. Sepuluh tabel COCOK.
- Skrip baca `python -m app.checks.models.check_detail_transaksi`: menampilkan baris detail beserta nota, status, produk, dan subtotal barang per nota sebelum promo dan poin.
- `TransaksiPromo` sudah ditulis di `app/models/transaksi_promo.py` sebagai association object (PK gabungan `id_transaksi, id_promo`, atribut `nominal_potongan`), dengan relasi `transaksi` ↔ `Transaksi.daftar_promo` dan `promo` ↔ `Promo.daftar_transaksi`. Kesebelas tabel COCOK dan tidak ada tabel tanpa model.
- Skrip baca `python -m app.checks.models.check_transaksi_promo`: menampilkan promo per nota dan ringkasan subtotal barang, total potongan promo, dan sisanya. Subtotal dihitung dengan query terpisah agar tidak tergandakan oleh join. Potongan tidak dihitung ulang dari definisi promo karena aturan basis/kombinasi promo belum disepakati; yang diperingatkan hanya total potongan yang melebihi subtotal atau nota berpromo tanpa detail.
- Tahap pemetaan ORM 11 tabel selesai. Langkah berikutnya mengikuti bagian 18 nomor 10: schema dan CRUD sesuai fitur yang diminta (lihat titik lanjut di bagian 0).
- Kebiasaan Git yang disepakati: sebelum `git commit`, periksa isi staging dengan `git diff --cached --name-only` agar `.env`, `.venv/`, atau file cadangan data tidak ikut, dan agar isi commit sesuai pesannya. Editor Git di laptop pengguna belum tentu `vi`; gunakan `git commit --no-edit` untuk menyelesaikan merge atau atur `core.editor`.
- Branch `frontend` milik anggota kelompok sudah di-merge ke `main` (commit `8f3d0af`, 22 November 2026). Frontend memakai hash routing manual di `frontend/src/routes/AppRouter.jsx`: alamat diawali `#/`, misalnya `#/internal` untuk login internal dan `#/pratinjau/owner`, `#/pratinjau/karyawan`, `#/pratinjau/staff` untuk pratinjau tanpa login.

Pembaruan 24 November 2026:

- Folder `backend/app/dao/` berisi fungsi query baca: `lokasi.py`, `produk.py`, dan `rentang_usia.py`. Keputusan pengguna: `app/dao/` resmi menggantikan `app/repositories/` (folder lama sudah dihapus). Perannya sama dengan lapisan repository di bagian 11: berisi query dan akses data lewat Session, tanpa commit, tanpa aturan bisnis.
- Skrip cek untuk DAO memakai akhiran `_dao` dan nama modul DAO-nya: `check_produk_dao` (sebelumnya `check_katalog`), `check_lokasi_dao` (sebelumnya `check_lokasi`), dan `check_rentang_usia_dao` (sebelumnya `check_rentang_dao`, masih kosong). Skrip cek ORM lama seperti `check_produk` dan `check_rentang_usia` tetap ada. Jalankan dari `backend`, misalnya `python -m app.checks.dao.check_produk_dao`.
- `app/dao/pengguna_internal.py` berisi `cari_by_nama_login` (tanpa saring status, agar service login dapat membedakan login tidak dikenal dari akun nonaktif), `ambil_pengguna`, dan `ambil_pengguna_aktif`. Dicek dengan `python -m app.checks.dao.check_pengguna_internal_dao` (hanya membaca, tidak mencetak `password_hash`). Hasil 24 November 2026: kelima akun dummy ditemukan dan id 9999 menghasilkan None. Pencarian `FAJAR.OWNER` juga menemukan `fajar.owner` karena collation server tidak membedakan huruf besar/kecil. Karena belum ada akun nonaktif, penyaringan `ambil_pengguna_aktif` belum teruji pada data nyata.
- `app/dao/pelanggan.py` berisi `ambil_pelanggan`, `cari_by_nomor_member`, `cari_by_telepon` (mencocokkan persis, jadi masukan harus dinormalisasi dulu dengan `normalisasi_telepon` di service), dan `tambah_pelanggan` (hanya `flush`, tanpa commit). Dicek dengan `python -m app.checks.dao.check_pelanggan_dao`. Mode bawaan hanya membaca dan pada 24 November 2026 semua baris OK. Flag `--uji-tambah` menguji `tambah_pelanggan` serta penolakan duplikat nomor member/telepon di dalam transaksi yang selalu di-rollback. Mode ini belum dijalankan dan dapat memajukan `AUTO_INCREMENT`.
- `app/dao/metode_pembayaran.py` (`daftar_metode`, `ambil_metode`) dan `app/dao/promo.py` (`daftar_promo`, `ambil_promo`, `ambil_banyak_promo`, `daftar_promo_dengan_pemakaian`) dicek bersama dengan `python -m app.checks.dao.check_metode_promo_dao` (hanya membaca). Pada 24 November 2026 semua baris OK. Ada dua catatan untuk service. Pertama, `ambil_banyak_promo` membuang id yang tidak ada tanpa error, sehingga service perlu membandingkan jumlah hasil untuk menolak promo tak dikenal. Kedua, hitungan `daftar_promo_dengan_pemakaian` mencakup nota `draft` dan `dibatalkan`, bukan hanya `selesai`.
- `app/dao/persediaan.py` berisi `ambil_persediaan`, `daftar_per_lokasi`, `sumber_lokasi` (baris dengan stok tersedia > 0, urut tersedia terbanyak lalu rak), `daftar_stok_menipis` (tersedia <= batas, opsional per lokasi), dan `kunci_persediaan` (`SELECT ... FOR UPDATE`), dengan ekspresi `STOK_TERSEDIA`. Dicek dengan `python -m app.checks.dao.check_persediaan_dao`: hasil DAO dibandingkan dengan perhitungan ulang di Python, dan bagian kunci selalu di-rollback tanpa mengubah data. Pada 24 November 2026 semua OK. Belum teruji pada data nyata: penyaringan stok tersedia 0, urutan antarrak untuk produk yang sama, dan perilaku menunggu kunci pada dua koneksi bersamaan.
- `app/dao/transaksi.py` diperbaiki: `nomor_nota_terakhir` memakai `startswith(..., autoescape=True)` agar `_`/`%` pada awalan tidak menjadi wildcard LIKE; `daftar_transaksi` mendapat `lewati` (offset) untuk pagination, menolak `batas < 1`/`lewati < 0`, dan memuat lokasi serta member sekaligus; `ambil_nota_lengkap` juga memuat lokasi, member, dan metode pembayaran. Aturan pakai untuk service: `nomor_baris_berikutnya` dipanggil setelah `kunci_transaksi` pada nota yang sama, dan pembuatan nomor nota diulang bila bentrok `uq_transaksi_nomor_nota`. Dicek dengan `python -m app.checks.dao.check_transaksi_dao` (hanya membaca; bagian kunci selalu di-rollback): hasil DAO dibandingkan dengan perhitungan ulang di Python, termasuk filter lokasi/status/tanggal, pagination, jumlah query tambahan (N+1), dan awalan berisi `_`/`%`. Pada 24 November 2026 semua OK. Belum teruji pada data nyata: penyaringan nota terhapus (belum ada `deleted_at` terisi), nomor baris setelah lebih dari satu baris, dan perilaku menunggu kunci pada dua koneksi bersamaan.
- `rentang_yang_memuat()` di `app/dao/rentang_usia.py` diperbaiki: kondisi rentang tanpa batas akhir sekarang `usia_akhir IS NULL` (sebelumnya keliru memeriksa `usia_awal IS NULL`, sehingga rentang seperti 14+ tidak pernah terpilih).
- Schema respons katalog publik (Pydantic 2.14.3) sudah ditulis di `app/schemas/`: `rentang_usia.py` (`RentangUsiaOut`), `lokasi.py` (`TokoOut`, `StokTokoOut`), dan `produk.py` (`ProdukDasarOut` → `ProdukKatalogOut` → `ProdukDetailOut`). Field hitungan `stok_tersedia` dan `stok_per_toko` wajib diisi tanpa default. Diuji dengan `python -m app.checks.schemas.check_schema_katalog` (hanya membaca).
- Catatan: baris dari `dao.produk.stok_per_toko()` belum membawa `no_telepon`, sehingga skrip cek mengambil data toko dari `daftar_toko_aktif()` dan memasangkannya lewat `id_lokasi`. Pertimbangkan menambah `Lokasi.no_telepon` ke query itu saat menulis service katalog.
- Service baca katalog sudah ditulis di `app/services/katalog.py`: `daftar_katalog(session, umur=None)`, `detail_produk(session, id_produk)` (None jika tidak ada/bukan Dijual; API yang menerjemahkan ke 404), `daftar_toko(session)`, dan `daftar_rentang(session)`. Tanpa commit karena hanya membaca. Umur negatif ditolak dengan `ValueError`. Endpoint API dan `main.py` belum ditulis.
- Framework HTTP terpasang: FastAPI 0.162.6 dengan uvicorn 0.54.0 (dari `requirements.txt`). API katalog publik sudah ditulis di `app/api/katalog.py` (prefix `/api/publik`, hanya GET, tanpa login): `GET /produk?umur=`, `GET /produk/{id_produk}` (404 jika tidak ada/bukan Dijual), `GET /lokasi`, `GET /rentang-usia`. `app/main.py` membuat app, memasang CORS dari `Settings.cors_origins` (hanya GET), dan menyertakan router; tanpa `create_all`. Jalankan dari `backend`: `uvicorn app.main:app --reload`, dokumentasi di `/docs`. Diuji dengan curl ke database lokal (200, 404, 422, CORS). Pagination belum ada karena data masih kecil; frontend belum tersambung.
- Skrip pengecekan dipindah dari `app/core/` ke `app/checks/` dengan `git mv`, dikelompokkan menurut lapisan yang diuji. `core/`: `check_database`. `models/`: `check_models`, `check_rentang_usia`, `check_metode_pembayaran`, `check_produk`, `check_promo`, `check_pelanggan`, `check_pengguna_internal`, `check_transaksi`, `check_detail_transaksi`, `check_transaksi_promo`. `dao/`: semua `check_*_dao`. `schemas/`: `check_schema_katalog`. `check_pelanggan` masuk `models/` karena yang dicek adalah data member lewat ORM; `normalisasi_telepon` hanya dipakai sebagai alat ukur. Logika skrip tidak diubah; yang diubah hanya docstring cara menjalankan. Skrip pengecekan baru diletakkan di `app/checks/<lapisan>/`.
