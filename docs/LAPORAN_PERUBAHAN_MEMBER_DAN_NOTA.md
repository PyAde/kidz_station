# Laporan Perubahan: Status Member, Perbaikan Produk Owner, dan Daftar Nota

Tanggal: 4 Desember 2026
Lingkup: backend FastAPI, frontend React, dokumentasi kontrak API, dan skrip pengecekan.
Status: perubahan belum di-commit. Hasil uji di bawah ini benar-benar dijalankan pada MariaDB lokal (`kidz_station`). Tampilan belum diperiksa di browser.

Laporan ini mencatat tiga tahap pekerjaan berurutan:

1. Fitur menonaktifkan dan mengaktifkan kembali member.
2. Tinjauan fitur staff dan owner, beserta satu perbaikan bug pada form ubah produk owner.
3. Daftar nota dari server untuk karyawan dan owner (`GET /api/internal/transaksi`).

Konteks sebelumnya, dalam sesi yang sama: staff diberi izin menghapus produk yang belum punya persediaan, dan karyawan bisa menghapus member yang belum pernah bertransaksi. Ringkasannya ada di bagian 5, karena beberapa file yang sama ikut berubah.

---

## 1. Menonaktifkan dan mengaktifkan kembali member

### Masalah

Tabel `pelanggan` sudah punya kolom `status_member` (`aktif`/`nonaktif`) yang dijaga CHECK database. Service kasir juga sudah memperlakukan member nonaktif seperti nonmember untuk urusan poin (`app/services/kasir.py`, fungsi `_member_aktif`). Tetapi belum ada endpoint atau tombol untuk mengubah status itu, sehingga semua member selalu `aktif`.

Fitur ini juga melengkapi tombol Hapus. Member yang sudah punya transaksi tidak boleh dihapus, karena riwayat notanya akan berubah menjadi nonmember. Jadi menonaktifkan adalah jalan keluarnya, sama seperti produk yang diubah ke "Tidak Dijual".

### Keputusan

- Hanya `status_member` yang boleh diubah lewat endpoint ini. Saldo poin dan data lain tidak boleh.
- Saldo poin **tidak** dihanguskan. Member yang diaktifkan lagi memakai saldo lamanya.
- Member nonaktif tetap boleh dipasang pada nota dan tetap tercatat di riwayat, tetapi tidak bisa memakai atau mengumpulkan poin.
- Kalau member dinonaktifkan saat masih terpasang di draft, draft itu tetap boleh dilanjutkan. Saat nota diselesaikan, status member dibaca ulang dari baris yang dikunci, sehingga nota diproses tanpa poin.

### Perubahan per lapisan

| Lapisan | File | Perubahan |
|---|---|---|
| Schema | `backend/app/schemas/member.py` | `MemberStatusIn` dengan `status_member: Literal["aktif", "nonaktif"]` dan `extra="forbid"`, sehingga field lain seperti `saldo_poin` ditolak dengan 422. |
| DAO | `backend/app/dao/pelanggan.py` | `ubah_status_pelanggan()` mengisi status lalu `flush`, tanpa commit. |
| Service | `backend/app/services/member.py` | `ubah_status_member()` mengunci baris member dengan `kunci_pelanggan` (`SELECT ... FOR UPDATE`), menolak member yang tidak ada, mengubah status hanya jika berbeda, lalu commit. Kunci ini sama dengan yang dipakai saat finalisasi nota, jadi status tidak bisa berubah di tengah perhitungan poin. |
| API | `backend/app/api/member.py` | `PATCH /api/internal/member/{id_pelanggan}/status` untuk karyawan dan owner. Pesan 409 saat menghapus member bertransaksi diubah menjadi `"Member sudah punya riwayat transaksi sehingga tidak dapat dihapus; nonaktifkan saja"`. |
| Frontend service | `frontend/src/services/transactionService.js` | `ubahStatusMember(idPelanggan, statusMember)`. |
| Frontend halaman | `frontend/src/pages/internal/employee/EmployeeDashboardPage.jsx` | Handler `handleChangeMemberStatus` memperbarui baris member di state setelah server membalas. |
| Frontend view | `frontend/src/pages/internal/employee/EmployeeViews.jsx` (`EmployeeCustomersView`) | Tombol **Nonaktifkan/Aktifkan** di samping **Hapus**, dengan konfirmasi yang menyebut saldo poin tetap tersimpan. Satu state `busy` mencegah dua aksi berjalan bersamaan. Judul pesan sukses diganti menjadi "Berhasil". |
| Matriks akses | `frontend/src/pages/internal/owner/OwnerViews.jsx` | Baris menjadi "Kelola member (daftar, nonaktifkan, hapus)". |
| Dokumentasi | `docs/KONTRAK_API.md` | Bagian baru `PATCH .../status` dan pesan 409 yang diperbarui. |
| Skrip cek | `backend/app/checks/api/check_api_member.py` | Kasus status: staff 403, nonaktifkan, nonaktifkan ulang, aktifkan, status tidak dikenal, field tambahan, dan member tidak ada. |

### Kontrak endpoint

```http
PATCH /api/internal/member/{id_pelanggan}/status
Content-Type: application/json

{ "status_member": "nonaktif" }
```

- 200: objek Member dengan status terbaru. Mengirim status yang sama tetap 200 tanpa perubahan.
- 403: peran selain karyawan dan owner.
- 404: `"Member tidak ditemukan"`.
- 422: status di luar `aktif`/`nonaktif`, ada field lain, atau `id_pelanggan` bukan bilangan bulat positif.

### Pemeriksaan alur kasir

Sebelum fitur dibuat, alur finalisasi di `app/services/kasir.py` sudah diperiksa:

- `selesaikan_nota` mengunci member dengan `pelanggan.kunci_pelanggan` sebelum menghitung poin.
- `_terapkan_poin` memakai saldo hanya jika `_member_aktif(member)`. Untuk member nonaktif, saldo dianggap tidak berlaku, sehingga permintaan memakai poin ditolak dengan 422 dan `poin_diperoleh` bernilai 0.
- `_ringkasan` pada draft juga membaca status terbaru, sehingga `poin_maksimal` langsung menjadi 0.

Karena itu, service kasir tidak perlu diubah untuk fitur ini.

---

## 2. Tinjauan fitur staff dan owner

### Bug yang diperbaiki

File: `frontend/src/pages/internal/owner/OwnerDashboardPage.jsx`

```js
// Sebelum
const targetProduct =
  products.find((p) => String(p.id_produk) === idRaw) || products[0];

// Sesudah
const targetProduct = products.find((p) => String(p.id_produk) === idRaw);
```

Dampak sebelum diperbaiki: membuka `#/internal/owner/produk/ubah/{id}` dengan ID yang tidak ada (misalnya produk yang baru dihapus) membuka form **produk pertama di daftar**. Menekan Simpan akan mengubah produk yang salah. `OwnerProductFormView` sebenarnya sudah punya tampilan "Produk tidak ditemukan", tetapi tidak pernah muncul karena fallback itu.

### Temuan lain dan keputusan

| Temuan | Keputusan |
|---|---|
| Belum ada endpoint daftar nota. Daftar nota karyawan hanya berasal dari `sessionStorage` browser, sehingga draft pegawai A tidak terlihat oleh pegawai B. Owner harus mengetik ID transaksi. | Dikerjakan di bagian 3. |
| Owner belum punya halaman Member di UI, walaupun API mengizinkan owner. | Belum dikerjakan; diusulkan memakai ulang halaman Pelanggan karyawan. |
| Persediaan tidak bisa dihapus, sehingga produk yang pernah diberi stok hanya bisa diubah ke "Tidak Dijual". | Belum dikerjakan; dapat dianggap sengaja untuk menjaga riwayat. Jika ditambah, syarat aman: stok 0 dan belum dipakai nota. |
| "Pembaruan stok" hanya menampilkan perubahan terakhir per rak. | Tidak diubah; sesuai kolom audit yang ada. Riwayat lengkap butuh tabel baru, padahal jumlah tabel (11) sudah melebihi batas tugas. |
| "Akun & akses" owner masih statis, dan kelola promo belum ada. | Tidak diubah; tercatat di luar cakupan (AGENTS.md bagian 16). |

---

## 3. Daftar nota dari server (`GET /api/internal/transaksi`)

### Masalah

- Halaman "Daftar nota" karyawan dan tabel "Nota terbaru" di dashboard hanya menampilkan nota yang pernah dibuka di browser itu, karena ID-nya disimpan di `sessionStorage`. Akibatnya, aturan proyek "pegawai B dapat melanjutkan draft pegawai A di toko yang sama" hanya bisa dijalankan kalau pegawai B tahu ID transaksinya.
- Halaman Transaksi owner tidak punya daftar nota, hanya form ID dan ringkasan agregat.
- Fungsi DAO `daftar_transaksi` dengan filter dan pagination sudah ada dan sudah diuji, tetapi belum dipakai service maupun API.

### Kewenangan

| Peran | Hasil |
|---|---|
| `karyawan` | Hanya nota toko penempatannya, termasuk draft kasir lain. `id_lokasi` dari request diabaikan, sama seperti `/kasir/produk`. Akun tanpa lokasi mendapat 403. |
| `owner` | Semua lokasi, atau satu lokasi bila `id_lokasi` diisi. |
| `staff` | 403. |

### Perubahan backend

| File | Perubahan |
|---|---|
| `backend/app/dao/transaksi.py` | Filter dipindah ke fungsi `_saring()` agar daftar dan hitungan memakai syarat yang sama. Filter baru `cari` mencocokkan potongan nomor nota dengan `contains(..., autoescape=True)`, sehingga `%` dan `_` dibaca sebagai huruf biasa. `daftar_transaksi` ikut memuat `pembuat`. Fungsi baru: `hitung_transaksi()` (jumlah total untuk pagination), `nilai_barang_per_nota()` (jumlah baris, subtotal, dan potongan barang per nota dalam satu query `GROUP BY`), dan `potongan_promo_per_nota()`. |
| `backend/app/schemas/kasir.py` | `NotaRingkasOut` dan `DaftarNotaOut` (`{data, total}`). |
| `backend/app/services/kasir.py` | `daftar_nota()` menentukan lokasi sesuai peran, mengambil halaman dan total, lalu menyusun ringkasan setiap nota. Fungsi ini hanya membaca dan tidak melakukan commit. |
| `backend/app/api/kasir.py` | Rute `GET /api/internal/transaksi` dengan validasi query: `status` (`draft`/`selesai`/`dibatalkan`), `id_lokasi` > 0, `cari` maksimal 30 karakter, `batas` 1–100 (default 20), dan `offset` ≥ 0. Parameter `status` memakai alias, karena nama `status` sudah dipakai modul `fastapi.status` di file itu. |

### Cara menghitung `total_bayar`

- Nota **selesai**: `jumlah_pembayaran` yang tersimpan. Nilai ini tidak dihitung ulang, supaya perubahan harga atau promo tidak mengubah nota lama.
- Nota **draft** dan **dibatalkan**: subtotal − potongan barang − potongan promo, sebelum potongan poin. Rumusnya sama dengan `ringkasan.sisa_tagihan` pada detail nota.

Detail barang dan promo dijumlahkan dalam **dua query terpisah**, bukan satu JOIN. Kalau digabung dengan JOIN, setiap baris barang akan terulang sebanyak jumlah promo, dan totalnya menjadi berlipat. Untuk satu halaman daftar, query yang berjalan selalu tetap: daftar nota beserta relasinya, hitungan total, agregasi barang, dan agregasi promo. Jumlahnya tidak bertambah sesuai banyaknya nota (tidak ada N+1).

### Contoh respons

```json
{
  "data": [
    {
      "id_transaksi": 4,
      "nomor_nota": "TK01-20261117-0001",
      "status_transaksi": "draft",
      "tanggal_transaksi": "2026-11-17T10:12:00",
      "id_lokasi": 1,
      "kode_lokasi": "TK01",
      "nama_lokasi": "Kidz Station Singaraja",
      "pelanggan": null,
      "nama_pembuat": "Gita Permata",
      "jumlah_baris": 2,
      "total_bayar": "450000.00"
    }
  ],
  "total": 5
}
```

Nilai di atas hanya ilustrasi bentuk respons. Nama toko dan pegawai diambil dari data dummy.

### Perubahan frontend

| File | Perubahan |
|---|---|
| `frontend/src/services/transactionService.js` | `ambilDaftarNota({ status, cari, id_lokasi, batas, offset, signal })`. |
| `frontend/src/components/internal/NotaListSection.jsx` (baru) | Komponen bersama karyawan dan owner: pencarian nomor nota, filter status, filter toko (owner), tabel desktop, kartu ponsel, tombol Sebelumnya/Berikutnya, serta keadaan memuat, kosong, gagal, dan tombol "Coba lagi". Permintaan lama dibatalkan dengan `AbortController` saat filter berganti. |
| `frontend/src/pages/internal/employee/EmployeeViews.jsx` | `EmployeeTransactionsView` memakai `NotaListSection`. Metrik "sesi ini" yang berasal dari browser dihapus. Form "Buka berdasarkan ID" dan tombol "+ Buat nota baru" tetap ada. |
| `frontend/src/pages/internal/employee/EmployeeDashboardPage.jsx` | Penyimpanan ID nota di `sessionStorage` (`bacaRecentIds`, `simpanRecentIds`) dihapus. Dashboard memuat ringkasan dari server setiap kali dibuka: 6 nota terbaru, serta jumlah draft dan selesai (dari field `total` dengan `batas=1`). Tabel dashboard mendapat kolom "Dibuat oleh". State `transactions` tetap ada, tetapi hanya sebagai cache untuk `initialNota` di halaman detail. Halaman detail tetap mengambil nota dari server bila cache kosong. |
| `frontend/src/pages/internal/owner/OwnerViews.jsx` | `OwnerTransactionsView` menampilkan "Semua nota" dengan kolom dan filter toko, di atas ringkasan per hari dan per pegawai yang sudah ada. Catatan API lama yang menyebut owner harus memakai ID dihapus. |
| `frontend/src/pages/internal/owner/OwnerDashboardPage.jsx` | Mengirim `locations` ke `OwnerTransactionsView`. |

### Dokumentasi dan skrip cek

- `docs/KONTRAK_API.md`: baris dan penjelasan `GET /api/internal/transaksi`, termasuk kewenangan, parameter, bentuk respons, dan arti `total_bayar`.
- `backend/app/checks/api/check_api_kasir.py`: kasus baru untuk staff 403, draft baru muncul di daftar toko sendiri, daftar karyawan tidak memuat lokasi lain, karyawan toko lain tidak melihat draft itu walaupun mengirim `id_lokasi`, ringkasan draft kosong di daftar owner, dan kesesuaian `total`.

---

## 4. Hasil pengujian

Semua uji berjalan pada MariaDB lokal. Setiap uji memakai satu session yang `commit`-nya diganti `flush`, lalu di-rollback di akhir. Data sebelum dan sesudah uji dibandingkan.

| Uji | Hasil |
|---|---|
| Uji sementara status member (termasuk menyelesaikan nota dengan member nonaktif) | 13/13 OK. Memakai poin ditolak 422; nota selesai dengan `status_penggunaan_poin = tidak_berlaku`, `poin_diperoleh = 0`, dan saldo member tidak berubah. Data sama sebelum dan sesudah. |
| Uji sementara daftar nota | 17/17 OK. Total dan jumlah barang setiap nota sama dengan `GET /transaksi/{id}`; urutan terbaru dulu; batas toko untuk `gita.tk01` dan `indah.tk02`; filter lokasi dan status; pencarian; `%` bukan wildcard; pagination `batas=2` digabung sama dengan daftar penuh; 422 untuk status dan batas tidak valid. |
| `python -m app.checks.api.check_api_kasir` | exit 0. Kasus daftar nota OK; rollback transaksi/detail/promo `(5, 5, 5) -> (5, 5, 5)`, stok dan saldo member sama. |
| `python -m app.checks.api.check_api_member` | 22/22 OK; jumlah pelanggan 7 sebelum dan sesudah. |
| `python -m app.checks.api.check_api_staff` | exit 0; jumlah produk dan persediaan sama sebelum dan sesudah. |
| `python -m app.checks.services.check_kasir_service` | exit 0, termasuk "Aturan poin nonaktif"; rollback transaksi, stok, saldo, dan status member sama. |
| `python -m app.checks.dao.check_transaksi_dao` | exit 0; tidak ada query tambahan saat membaca lokasi/member; pagination OK. |
| `python -m app.checks.models.check_models` | Semua tabel COCOK; tidak ada tabel tanpa model. |
| `npm run build` (frontend) | Berhasil. |

Catatan cara uji:

- Skrip cek API resmi meminta password lewat `getpass`. Dalam sesi ini, skrip itu dijalankan lewat skrip pembungkus sementara yang mengganti fungsi `login` dengan token buatan langsung (`app.core.token.buat_token`). Logika skrip resmi tidak diubah untuk keperluan ini. Pengguna tetap bisa menjalankannya dengan cara biasa dari folder `backend`.
- Uji yang membuat data lalu di-rollback dapat memajukan `AUTO_INCREMENT` tabel `produk`, `pelanggan`, dan `transaksi`, karena MariaDB tidak mengembalikan nomor itu saat rollback. Isi datanya tidak berubah.

### Belum diuji

- Tampilan dan interaksi di browser, termasuk tampilan ponsel.
- Dua kasir yang benar-benar bersamaan di dua browser. Data dummy hanya punya satu karyawan di TK01 (`gita.tk01`); `hadi.tk01` adalah staf persediaan dan `indah.tk02` berada di toko lain.

### Cara mencoba manual

1. Jalankan backend dari `backend`: `python -m uvicorn app.main:app --reload`.
2. Jalankan frontend dari `frontend`: `npm run dev`.
3. Login sebagai `gita.tk01`, buat nota draft, lalu buka menu "Daftar nota". Draft itu muncul tanpa perlu memasukkan ID. Buka juga dari browser atau jendela privat lain dengan akun yang sama; draft tetap terlihat karena datanya dari server, bukan dari `sessionStorage`.
4. Login sebagai `indah.tk02` (toko lain). Draft TK01 tidak muncul.
5. Login sebagai `fajar.owner`, buka menu Transaksi. Semua nota terlihat, dan filter toko bekerja.
6. Sebagai `gita.tk01`, buka menu Pelanggan, nonaktifkan seorang member, lalu buat nota dengan member itu. Poin tidak ditawarkan.

---

## 5. Konteks sebelumnya dalam sesi yang sama

Beberapa file di atas juga memuat perubahan dari permintaan sebelumnya:

- **Hapus produk oleh staff:** izin `DELETE /api/internal/produk/{id}` dibuka untuk staff dan owner (`api/produk.py`); tombol Hapus di `StaffProductsView.jsx` dan handler di `InventoryDashboardPage.jsx`. Aturan lama tetap berlaku: produk yang sudah punya persediaan ditolak dengan 409.
- **Hapus member oleh karyawan:** `pelanggan_punya_transaksi()` dan `hapus_pelanggan()` di `dao/pelanggan.py`, `hapus_member()` di `services/member.py`, `DELETE /api/internal/member/{id}`, tombol Hapus di halaman Pelanggan, dan `hapusMember()` di `transactionService.js`. Penghapusan memakai perintah `DELETE` langsung, bukan `session.delete()`, karena relasi `daftar_transaksi` dapat membuat ORM mengosongkan `transaksi.id_pelanggan` (kolom nullable) tanpa peringatan. Member yang masih dirujuk nota ditolak oleh FK database atau oleh pemeriksaan service sebelumnya.

## 6. Daftar file yang berubah

Backend:

- `backend/app/api/kasir.py`
- `backend/app/api/member.py`
- `backend/app/api/produk.py`
- `backend/app/dao/pelanggan.py`
- `backend/app/dao/transaksi.py`
- `backend/app/schemas/kasir.py`
- `backend/app/schemas/member.py`
- `backend/app/services/kasir.py`
- `backend/app/services/member.py`
- `backend/app/checks/api/check_api_kasir.py`
- `backend/app/checks/api/check_api_member.py`
- `backend/app/checks/api/check_api_staff.py`

Frontend:

- `frontend/src/components/internal/NotaListSection.jsx` (baru)
- `frontend/src/services/transactionService.js`
- `frontend/src/pages/internal/employee/EmployeeDashboardPage.jsx`
- `frontend/src/pages/internal/employee/EmployeeViews.jsx`
- `frontend/src/pages/internal/owner/OwnerDashboardPage.jsx`
- `frontend/src/pages/internal/owner/OwnerViews.jsx`
- `frontend/src/pages/internal/staff/InventoryDashboardPage.jsx`
- `frontend/src/pages/internal/staff/StaffProductsView.jsx`

Dokumentasi:

- `docs/KONTRAK_API.md`
- `docs/LAPORAN_PERUBAHAN_MEMBER_DAN_NOTA.md` (laporan ini)

Tidak diubah oleh pekerjaan ini, walaupun berstatus berubah di Git: `kidz_station.sql` dan `docs/LAPORAN_PEMERIKSAAN_TRIGGER.md`. Keduanya sudah berubah sebelum sesi ini dimulai.
