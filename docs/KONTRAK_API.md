# Kontrak API Kidz Station

Kesepakatan bentuk request dan respons antara backend (FastAPI) dan frontend (React). Frontend boleh membuat halaman dengan data tiruan lebih dulu, asalkan **bentuk datanya sama persis** dengan contoh di dokumen ini. Begitu endpoint asli selesai, data tiruan tinggal diganti dengan `fetch`.

Endpoint katalog, auth, member, produk, persediaan, laporan, dan kasir terdaftar di `app.main`. Daftar rute FastAPI tersedia di `/openapi.json`.

## 0. Aturan umum

### Alamat

| Awalan | Untuk | Perlu token? |
|---|---|---|
| `/api/publik/...` | Katalog untuk pengunjung (sudah ada) | Tidak |
| `/api/auth/...` | Login dan data pengguna yang sedang login (sudah ada) | `/login` tidak, `/saya` ya |
| `/api/internal/...` | Semua fitur pegawai: member, produk, stok, kasir, laporan | **Ya** |

Aturan untuk `apiClient.js`: kirim header `Authorization: Bearer <token>` untuk setiap request ke `/api/internal/...` dan `/api/auth/saya`. Request ke `/api/publik/...` tidak perlu token.

### Peran dan lokasi pada endpoint yang terdaftar

| Peran | Boleh mengakses | Batas lokasi |
|---|---|---|
| `owner` | Member, produk, persediaan, laporan, data pendukung kasir, dan baca nota. | Persediaan, laporan, dan nota lintas lokasi. Pencarian produk kasir memerlukan pilihan toko aktif. |
| `staff` | Daftar, tambah, dan ubah produk serta persediaan. Hapus produk yang belum punya persediaan. | Produk bersifat global. Persediaan terbatas pada lokasi penempatan akun yang diautentikasi. |
| `karyawan` | Cari, daftar, tambah, nonaktifkan/aktifkan, dan hapus member (yang belum bertransaksi). Baca data pendukung kasir serta buat, baca, dan ubah nota. | Data member lintas lokasi. Nota dan pencarian barang kasir terbatas pada lokasi penempatan. |

### Format data

- **Uang** (`harga_jual`, `jumlah_pembayaran`, dll.) dikirim sebagai **string desimal**, misalnya `"350000.00"`. Ini perilaku bawaan Pydantic untuk `Decimal` supaya tidak ada pembulatan float. Di frontend, ubah dengan `Number(...)` hanya untuk tampilan.
- **Tanggal** memakai format ISO: `"2026-11-28"`; tanggal dan jam: `"2026-11-28T15:30:00"`.
- **Nomor telepon member**: angka saja, diawali `08`, misalnya `"081234567890"`.
- **Nomor member**: format `M-0001`, `M-0002`, dst. (sama dengan data contoh).
- **SKU**: format `KODE-NNN`, misalnya `GP-013`. SKU juga dipakai sebagai nama file gambar produk.

### Kode status dan bentuk error

Error dari endpoint memiliki field `detail`. Untuk 422, validasi FastAPI dan validasi bisnis produk, persediaan, laporan, serta kasir memakai daftar kesalahan per field. Validasi bisnis saat mendaftarkan member mengirim pesan string, misalnya `{ "detail": "Tanggal lahir tidak boleh di masa depan" }`. Error 401, 403, 404, dan 409 menggunakan pesan string.

| Kode | Arti | Contoh |
|---|---|---|
| 200 | Berhasil | Ambil atau ubah data |
| 201 | Data baru dibuat | Tambah produk, daftar member, buat nota |
| 204 | Berhasil, tanpa isi | Hapus produk, hapus member |
| 401 | Belum login atau token tidak sah/kedaluwarsa | Frontend: logout dan kembali ke halaman login |
| 403 | Login, tetapi peran/lokasi tidak berhak | Karyawan membuka laporan owner |
| 404 | Data tidak ditemukan | Member dengan nomor itu tidak ada |
| 409 | Bentrok dengan data yang ada atau aturan bisnis | SKU sudah dipakai, stok tidak cukup, nota sudah selesai |
| 422 | Isi request tidak valid | Field wajib kosong, harga negatif |

---

## 1. Auth (sudah selesai)

### `POST /api/auth/login`

```json
// request
{ "nama_login": "fajar.owner", "password": "..." }

// 200
{
  "access_token": "eyJ...",
  "token_type": "bearer",
  "pengguna": {
    "id_pengguna": 1,
    "nama_lengkap": "Fajar Nugroho",
    "jabatan": "Pemilik",
    "peran_akses": "owner",
    "id_lokasi": null
  }
}
```

401 `"Nama login atau password salah"`, 403 `"Akun tidak aktif"`, 422 input kosong.

### `GET /api/auth/saya`

200: objek `pengguna` seperti di atas. 401: token tidak ada/tidak sah. Dipanggil saat aplikasi dibuka untuk memulihkan sesi.

Arah halaman setelah login: `owner` → dashboard owner, `staff` → dashboard staff, `karyawan` → kasir.

---

## Katalog publik

| Endpoint | Respons 200 dan filter |
|---|---|
| `GET /api/publik/produk?umur=7` | Daftar produk berstatus `Dijual` dengan total `stok_tersedia` di toko aktif. Filter `umur` opsional, berupa bilangan bulat 0–150. |
| `GET /api/publik/produk/{id_produk}` | Objek produk beserta `stok_tersedia` dan `stok_per_toko`. ID harus positif. Jika produk tidak ditemukan atau tidak dijual, responsnya 404. |
| `GET /api/publik/lokasi` | Daftar toko aktif dengan `id_lokasi`, `kode_lokasi`, `nama_lokasi`, `alamat_lokasi`, dan `no_telepon`. |
| `GET /api/publik/rentang-usia` | Daftar objek `{id_rentang_usia, usia_awal, usia_akhir}`. Nilai `usia_akhir` bisa `null`. |

Objek produk publik memuat `id_produk`, `sku`, `nama_produk`, `merek`, `nama_kategori`, `jenis_kelamin_sasaran`, `harga_jual`, dan `rentang_usia` di samping field stok. Setiap elemen `stok_per_toko` memuat field lokasi yang sama dengan daftar toko, ditambah `stok_tersedia` di toko itu.

---

## 2. Member (No. 8) — peran: `karyawan`, `owner`

Objek **Member**:

```json
{
  "id_pelanggan": 1,
  "nomor_member": "M-0001",
  "nama_pelanggan": "Agus Santoso",
  "no_telepon": "081200000001",
  "tanggal_lahir": "1990-03-14",
  "tanggal_daftar": "2026-01-05",
  "status_member": "aktif",
  "saldo_poin": 128
}
```

### `GET /api/internal/member/cari?kata_kunci=081200000001`

Cari satu member berdasarkan **nomor member** (`M-0001`) atau **nomor telepon** (`0812...`). Panjang `kata_kunci` harus 1–30 karakter.

- 200: objek Member
- 404: `"Member tidak ditemukan"`

### `GET /api/internal/member?batas=50&offset=0`

Daftar member untuk halaman member, urut terbaru. `batas` opsional (1–100, default 50) dan `offset` opsional (minimal 0, default 0). Respons 200 berbentuk `{ "data": [Member, ...], "total": 5 }`.

### `POST /api/internal/member`

```json
// request
{ "nama_pelanggan": "Komang Ayu Lestari", "no_telepon": "081277778888", "tanggal_lahir": "2001-05-17" }
```

`tanggal_lahir` boleh `null`. Server mengisi sendiri `nomor_member` (nomor berikutnya), `tanggal_daftar` (hari ini), `status_member` (`"aktif"`), dan `saldo_poin` (0).

- 201: objek Member
- 409: `"Nomor telepon sudah terdaftar"`
- 422: nama kosong, tanggal lahir di masa depan, atau nomor telepon setelah normalisasi tidak terdiri dari 10–13 digit yang diawali `08`

### `PATCH /api/internal/member/{id_pelanggan}/status`

```json
// request
{ "status_member": "nonaktif" }
```

Menonaktifkan atau mengaktifkan kembali member. Hanya `status_member` yang diterima (`"aktif"` atau `"nonaktif"`); field lain ditolak. Saldo poin tidak diubah, sehingga member yang diaktifkan lagi memakai saldo lamanya. Mengirim status yang sama dengan status sekarang tetap 200 tanpa perubahan.

Selama nonaktif, member tetap dapat dipasang pada nota dan tercatat di riwayat, tetapi diperlakukan seperti nonmember untuk poin (lihat [Aturan Bisnis Kasir](ATURAN_BISNIS_KASIR.md)). Jika member dinonaktifkan saat terpasang di draft, status dibaca ulang saat finalisasi sehingga nota diselesaikan tanpa poin.

- 200: objek Member dengan status terbaru
- 403: peran selain karyawan dan owner
- 404: `"Member tidak ditemukan"`
- 422: status di luar `aktif`/`nonaktif`, field lain dikirim, atau `id_pelanggan` bukan bilangan bulat positif

### `DELETE /api/internal/member/{id_pelanggan}`

Menghapus permanen member yang belum dirujuk nota apa pun, termasuk nota draft, dibatalkan, atau terhapus logis. Member yang sudah bertransaksi tidak dapat dihapus agar riwayat nota tidak berubah menjadi nonmember; nonaktifkan saja.

- 204: terhapus
- 403: peran selain karyawan dan owner
- 404: `"Member tidak ditemukan"`
- 409: `"Member sudah punya riwayat transaksi sehingga tidak dapat dihapus; nonaktifkan saja"`
- 422: `id_pelanggan` bukan bilangan bulat positif

---

## 3. Produk dan persediaan (No. 7) — peran: `staff`, `owner`

Pilihan rentang usia untuk form produk memakai endpoint yang sudah ada: `GET /api/publik/rentang-usia`.

Objek **Produk**:

```json
{
  "id_produk": 2,
  "sku": "GP-078",
  "nama_produk": "Gunpla RX-78-2 High Grade",
  "merek": "Bandai",
  "nama_kategori": "Model Kit",
  "jenis_kelamin_sasaran": "Semua",
  "harga_jual": "350000.00",
  "status_produk": "Dijual",
  "rentang_usia": { "id_rentang_usia": 5, "usia_awal": 13, "usia_akhir": null }
}
```

`jenis_kelamin_sasaran` menerima `"Semua"`, `"Laki-laki"`, atau `"Perempuan"` dan default-nya `"Semua"` saat membuat produk. `status_produk` bernilai `"Dijual"` atau `"Tidak Dijual"`.

### `GET /api/internal/produk?status=Dijual&cari=gundam`

Kedua parameter opsional. `cari` mencocokkan SKU, nama, atau merek. 200: `[Produk, ...]`.

### `POST /api/internal/produk`

```json
// request
{
  "sku": "GP-013",
  "nama_produk": "MG 1/100 ν (Nu) Gundam Ver.Ka",
  "merek": "Bandai",
  "nama_kategori": "Model Kit",
  "id_rentang_usia": 5,
  "jenis_kelamin_sasaran": "Semua",
  "harga_jual": "1250000.00"
}
```

- 201: objek Produk (status awal `"Dijual"`)
- 409: `"SKU sudah dipakai produk lain"`
- 422: field wajib kosong, SKU setelah normalisasi tidak terdiri dari 2–4 huruf kapital, tanda hubung, dan 3 digit, harga negatif atau lebih dari dua angka desimal, atau `id_rentang_usia` tidak ditemukan

### `PATCH /api/internal/produk/{id_produk}`

Kirim hanya field yang berubah. **SKU tidak bisa diubah** karena terikat dengan nama file gambar.

```json
{ "harga_jual": "1199000.00", "status_produk": "Tidak Dijual" }
```

- 200: objek Produk
- 404: produk tidak ada
- 422: SKU atau field lain di luar schema dikirim, atau nilai perubahan tidak valid (termasuk rentang usia tidak ditemukan)

Menonaktifkan produk = `PATCH` dengan `"status_produk": "Tidak Dijual"`. Produk tidak lagi muncul di katalog, tetapi riwayat transaksinya tetap utuh.

### `DELETE /api/internal/produk/{id_produk}` — `staff`, `owner`

Menghapus permanen produk yang tidak memiliki baris persediaan. Riwayat transaksi merujuk ke produk melalui persediaan.

- 204: terhapus
- 403: peran selain staff dan owner
- 404: produk tidak ditemukan
- 409: `"Produk sudah punya stok atau transaksi; nonaktifkan saja"`

Objek **Persediaan**:

```json
{
  "id_persediaan": 4,
  "id_lokasi": 2,
  "kode_lokasi": "TK02",
  "id_produk": 4,
  "sku": "DC-034",
  "nama_produk": "Diecast Nissan Skyline R34 1:64",
  "kode_rak": "R-01",
  "stok_total": 3,
  "stok_disisihkan": 0,
  "stok_tersedia": 3,
  "batas_stok_minimum": 3,
  "menipis": true,
  "diperbarui_pada": "2026-11-20T10:15:00",
  "diperbarui_oleh": "Indah Puspita"
}
```

`stok_tersedia = stok_total - stok_disisihkan`. `menipis = stok_tersedia <= batas_stok_minimum` (sesuai Laporan I).

### `GET /api/internal/persediaan?menipis=true&id_lokasi=2`

Staff otomatis hanya melihat lokasinya sendiri (`id_lokasi` diabaikan). Owner boleh memilih lokasi; tanpa `id_lokasi` berarti semua lokasi. 200: `[Persediaan, ...]`.

### `POST /api/internal/persediaan`

Menambah produk ke rak di lokasi tertentu.

```json
{
  "id_produk": 13,
  "kode_rak": "R-C1",
  "stok_total": 4,
  "stok_disisihkan": 0,
  "batas_stok_minimum": 1,
  "biaya_rata_rata": "980000.0000",
  "id_lokasi": 1
}
```

Owner wajib mengirim `id_lokasi` yang ada di database. Untuk staff, server selalu memakai lokasi penempatan akun yang diautentikasi. `diperbarui_oleh` diisi server dari pengguna yang login.

- 201: objek Persediaan
- 409: `"Produk ini sudah ada di rak tersebut"`
- 422: lokasi wajib untuk owner tetapi kosong, lokasi atau produk tidak ditemukan, angka negatif, atau `stok_disisihkan` > `stok_total`

### `PATCH /api/internal/persediaan/{id_persediaan}`

```json
{ "stok_total": 12, "stok_disisihkan": 2, "batas_stok_minimum": 3 }
```

- 200: objek Persediaan
- 403: persediaan di lokasi lain (untuk staff)
- 404: persediaan tidak ditemukan
- 422: angka negatif, field di luar ketiga field stok, atau `stok_disisihkan` > `stok_total` setelah nilai baru digabung dengan nilai yang tersimpan

---

## 4. Laporan owner (No. 13) — peran: `owner`

Kelima endpoint aktif dan mengembalikan daftar. Hasil kosong berupa `[]`.

Laporan transaksi menghitung transaksi `selesai` dengan `deleted_at IS NULL`. Parameter opsional `dari` dan `sampai` mengikuti `tanggal_pembayaran` dengan format `YYYY-MM-DD`. Server memakai interval mulai pukul 00.00 pada tanggal awal sampai sebelum pukul 00.00 hari sesudah tanggal akhir. Jika `dari` melewati `sampai`, responsnya 422. Hilangkan parameter untuk membiarkan batasnya terbuka. Semua laporan menerima `id_lokasi` opsional.

### 4.1 `GET /api/internal/laporan/produk-terlaris?batas=5&id_lokasi=1`

`batas` bernilai 1–50 dengan default 5. Urutan berdasarkan `jumlah_terjual` terbesar lalu SKU. `penjualan_kotor` menjumlahkan `jumlah × harga_satuan`.

```json
[
  { "id_produk": 2, "sku": "GP-078", "nama_produk": "Gunpla RX-78-2 High Grade", "jumlah_terjual": 7, "penjualan_kotor": "2450000.00" }
]
```

### 4.2 `GET /api/internal/laporan/penjualan?per=hari&dari=2026-11-01&sampai=2026-11-30`

`per` menerima `hari` (default) atau `bulan`. Format periode masing-masing `YYYY-MM-DD` dan `YYYY-MM`, diurutkan dari periode paling awal. Setiap nota dihitung sekali.

```json
[
  { "periode": "2026-11-12", "jumlah_transaksi": 3, "penjualan_bersih": "498500.00" }
]
```

`penjualan_bersih` = jumlah `jumlah_pembayaran` (setelah semua potongan).

### 4.3 `GET /api/internal/laporan/kategori`

```json
[
  { "nama_kategori": "Model Kit", "jumlah_terjual": 4, "penjualan_kotor": "4200000.00" }
]
```

Semua kategori yang cocok dikembalikan, urut dari `penjualan_kotor` terbesar lalu nama kategori. `penjualan_kotor` = Σ `jumlah × harga_satuan`.

### 4.4 `GET /api/internal/laporan/stok-menipis?id_lokasi=2`

Daftar objek Persediaan dengan `menipis = true`, urut dari selisih `stok_tersedia - batas_stok_minimum` terkecil, lalu lokasi, rak, dan ID persediaan. Laporan ini membaca stok saat ini.

### 4.5 `GET /api/internal/laporan/pegawai`

```json
[
  { "id_pengguna": 2, "nama_lengkap": "...", "jumlah_transaksi": 12, "penjualan_bersih": "3150000.00" }
]
```

Pegawai adalah pembuat nota (`created_by`). Setiap nota dihitung sekali. Urutan berdasarkan `penjualan_bersih` terbesar, lalu nama dan ID pegawai.

---

## 5. Kasir (No. 11)

Endpoint kasir aktif dan mengikuti [Aturan Bisnis Kasir](ATURAN_BISNIS_KASIR.md).

### Data pendukung

Data pendukung tersedia untuk karyawan dan owner. Karyawan memakai toko penempatannya dan nilai `id_lokasi` dari request diabaikan. Owner wajib menyertakan `id_lokasi` toko aktif pada pencarian produk, dengan respons 422 bila lokasi kosong atau tidak sesuai.

| Endpoint | Isi |
|---|---|
| `GET /api/internal/kasir/produk?cari=gundam&id_lokasi=1` | Produk `Dijual` yang stok tersedianya positif di toko tersebut. Hasil memuat `id_persediaan`, `kode_rak`, `stok_tersedia`, `sku`, `nama_produk`, `harga_jual`, dan `rentang_usia`. Parameter opsional `cari` mencocokkan SKU, nama, atau merek. |
| `GET /api/internal/promo` | `[{ "id_promo", "nama_promo", "jenis_diskon", "nilai_diskon" }]` |
| `GET /api/internal/metode-pembayaran` | `[{ "id_metode_pembayaran", "nama_metode" }]` |

Objek **Nota** (dikembalikan oleh semua endpoint di bawah):

```json
{
  "id_transaksi": 6,
  "nomor_nota": "TK01-20261128-0001",
  "status_transaksi": "draft",
  "tanggal_transaksi": "2026-11-28T15:30:00",
  "id_lokasi": 1,
  "pelanggan": null,
  "baris": [
    {
      "no_baris": 1,
      "id_persediaan": 2,
      "sku": "GP-078",
      "nama_produk": "Gunpla RX-78-2 High Grade",
      "jumlah": 1,
      "harga_satuan": "350000.00",
      "potongan_per_produk": "0.00",
      "usia_pengguna": 14,
      "subtotal": "350000.00"
    }
  ],
  "promo": [
    { "id_promo": 3, "nama_promo": "Promo Model Kit 15%", "nominal_potongan": "52500.00" }
  ],
  "ringkasan": {
    "subtotal": "350000.00",
    "potongan_barang": "0.00",
    "potongan_promo": "52500.00",
    "sisa_tagihan": "297500.00",
    "poin_maksimal": 0,
    "potongan_poin": "0.00",
    "total_bayar": "297500.00",
    "perkiraan_poin_diperoleh": 0
  },
  "pembayaran": null
}
```

`pelanggan` berisi objek Member atau `null` (nonmember). `pembayaran` terisi setelah nota selesai dengan field `id_metode_pembayaran`, `nama_metode`, `tanggal_pembayaran`, `jumlah_pembayaran`, dan `referensi_pembayaran`. Angka di `ringkasan` dihitung server. Pada nota selesai, `total_bayar`, `potongan_poin`, dan `perkiraan_poin_diperoleh` mengikuti nilai final yang disimpan.

### Alur endpoint

Karyawan dapat membuat dan mengubah nota pada toko aktif penempatannya. Karyawan hanya dapat membuka nota dari lokasi sendiri. Owner dapat membaca nota melalui GET dari semua lokasi. Perubahan oleh owner mendapat 403 dengan pesan `Owner hanya dapat melihat nota`. Endpoint nota mengembalikan objek Nota, termasuk DELETE pada baris atau promo.

| Endpoint | Request | Kegunaan |
|---|---|---|
| `GET /api/internal/transaksi?status=draft&cari=TK01&id_lokasi=1&batas=20&offset=0` | — | Daftar nota ringkas, lihat penjelasan di bawah tabel. 200 |
| `POST /api/internal/transaksi` | `{ "id_pelanggan": null }` | Buat nota draft. 201 |
| `GET /api/internal/transaksi/{id}` | – | Lihat nota |
| `PATCH /api/internal/transaksi/{id}` | `{ "id_pelanggan": 1 }` | Pasang/lepas member (`null` = nonmember) |
| `POST /api/internal/transaksi/{id}/baris` | `{ "id_persediaan": 2, "jumlah": 1, "potongan_per_produk": "0.00" }`; `usia_pengguna` opsional, misalnya `14` | Tambah barang atau gabungkan baris identik. 201 |
| `PATCH /api/internal/transaksi/{id}/baris/{no_baris}` | `{ "jumlah": 2 }`; opsional `potongan_per_produk` dan `usia_pengguna` | Ubah jumlah/potongan/usia |
| `DELETE /api/internal/transaksi/{id}/baris/{no_baris}` | – | Hapus barang |
| `PUT /api/internal/transaksi/{id}/promo/{id_promo}` | – | Pasang promo. Pengulangan tetap menghasilkan satu pemakaian promo. |
| `DELETE /api/internal/transaksi/{id}/promo/{id_promo}` | – | Lepas promo |
| `POST /api/internal/transaksi/{id}/selesaikan` | lihat di bawah | Bayar dan selesaikan |
| `POST /api/internal/transaksi/{id}/batalkan` | – | Batalkan draft |

Daftar nota (`GET /api/internal/transaksi`):

- Karyawan selalu mendapat nota toko penempatannya, termasuk draft buatan kasir lain; `id_lokasi` dari request diabaikan. Owner mendapat semua lokasi, atau satu lokasi bila `id_lokasi` diisi. Staff 403.
- Semua parameter opsional. `status`: `draft`, `selesai`, atau `dibatalkan`. `cari`: potongan nomor nota (maksimal 30 karakter, `%` dan `_` dibaca sebagai huruf biasa). `batas`: 1–100, default 20. `offset`: minimal 0. Nota terhapus logis tidak ikut. Urutan terbaru dulu.
- Respons `{ "data": [NotaRingkas, ...], "total": 5 }`, dengan `total` berupa jumlah seluruh nota yang cocok dengan filter, bukan hanya halaman ini.

```json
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
```

`pelanggan` berbentuk objek Member atau `null`. `total_bayar` pada nota selesai adalah `jumlah_pembayaran` yang tersimpan. Pada draft dan nota dibatalkan, nilainya adalah sisa tagihan (subtotal − potongan barang − potongan promo) sebelum potongan poin, sama dengan `ringkasan.sisa_tagihan` pada detail nota. Rincian barang, promo, dan pembayaran tetap diambil lewat `GET /api/internal/transaksi/{id}`.

Request `selesaikan`:

```json
{
  "gunakan_poin": true,
  "poin_digunakan": 50,
  "id_metode_pembayaran": 1,
  "uang_diterima": "300000.00",
  "referensi_pembayaran": null
}
```

- `uang_diterima` wajib untuk Tunai (kembalian = `uang_diterima - total_bayar`, hanya ditampilkan, tidak disimpan). Untuk metode lain, `referensi_pembayaran` wajib.
- Jika `gunakan_poin` false, `poin_digunakan` wajib nol.
- 200: objek Nota dengan `status_transaksi: "selesai"`.
- 409: `"Stok tidak cukup untuk GP-078"`, `"Nota sudah selesai"`, `"Nota belum berisi barang"`.
- 422: poin melebihi saldo atau batas, uang kurang dari total, referensi kosong untuk non-tunai.

Aturan `usia_pengguna` pada tambah dan ubah baris:

- Tidak dikirim atau `null` pada tambah baris: backend menyimpan `usia_awal` rentang usia produk tanpa pengecekan rentang. Respons tetap memuat `usia_pengguna` berisi nilai yang tersimpan.
- Dikirim: harus bilangan bulat `>= 0` dan berada dalam rentang produk; selain itu 422 dengan `loc` berakhir `usia_pengguna`.
- Pada `PATCH` baris: field tidak dikirim berarti nilai lama tetap, `null` mengisi ulang dengan `usia_awal`, dan angka diperiksa terhadap rentang.
- Penggabungan baris identik membandingkan usia yang tersimpan, termasuk hasil isian otomatis.

Error umum kasir mencakup 404 untuk nota, baris, atau promo yang tidak ditemukan, 403 untuk akses nota di lokasi lain, 409 untuk perubahan pada nota yang sudah tidak berstatus draft, dan 422 untuk usia di luar rentang produk, barang dari lokasi lain, atau masukan lain yang tidak valid.
