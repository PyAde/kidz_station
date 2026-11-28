# Kontrak API Kidz Station

Kesepakatan bentuk request dan respons antara backend (FastAPI) dan frontend (React). Frontend boleh membuat halaman dengan data tiruan lebih dulu, asalkan **bentuk datanya sama persis** dengan contoh di dokumen ini. Begitu endpoint asli selesai, data tiruan tinggal diganti dengan `fetch`.

Status: **draf 28 November 2026**. Perubahan kontrak dikabarkan di grup lebih dulu, baru kodenya diubah.

## 0. Aturan umum

### Alamat

| Awalan | Untuk | Perlu token? |
|---|---|---|
| `/api/publik/...` | Katalog untuk pengunjung (sudah ada) | Tidak |
| `/api/auth/...` | Login dan data pengguna yang sedang login (sudah ada) | `/login` tidak, `/saya` ya |
| `/api/internal/...` | Semua fitur pegawai: member, produk, stok, kasir, laporan | **Ya** |

Aturan untuk `apiClient.js`: kirim header `Authorization: Bearer <token>` untuk setiap request ke `/api/internal/...` dan `/api/auth/saya`. Request ke `/api/publik/...` tidak perlu token.

### Peran dan lokasi

| Peran | Boleh mengakses | Batas lokasi |
|---|---|---|
| `owner` | Semua endpoint internal | Semua lokasi; boleh memilih `id_lokasi` lewat parameter |
| `staff` | Produk dan persediaan | Hanya `id_lokasi` miliknya (diambil dari token, bukan dari request) |
| `karyawan` | Member dan kasir | Hanya `id_lokasi` miliknya |

### Format data

- **Uang** (`harga_jual`, `jumlah_pembayaran`, dll.) dikirim sebagai **string desimal**, misalnya `"350000.00"`. Ini perilaku bawaan Pydantic untuk `Decimal` supaya tidak ada pembulatan float. Di frontend, ubah dengan `Number(...)` hanya untuk tampilan.
- **Tanggal** memakai format ISO: `"2026-11-28"`; tanggal dan jam: `"2026-11-28T15:30:00"`.
- **Nomor telepon member**: angka saja, diawali `08`, misalnya `"081234567890"`.
- **Nomor member**: format `M-0001`, `M-0002`, dst. (sama dengan data contoh).
- **SKU**: format `KODE-NNN`, misalnya `GP-013`. SKU juga dipakai sebagai nama file gambar produk.

### Kode status dan bentuk error

Semua error berbentuk `{ "detail": "pesan untuk ditampilkan" }`, kecuali 422 (bawaan FastAPI, `detail` berupa daftar kesalahan per field).

| Kode | Arti | Contoh |
|---|---|---|
| 200 | Berhasil | Ambil atau ubah data |
| 201 | Data baru dibuat | Tambah produk, daftar member, buat nota |
| 204 | Berhasil, tanpa isi | Hapus |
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

Cari satu member berdasarkan **nomor member** (`M-0001`) atau **nomor telepon** (`0812...`). Dipakai di kasir.

- 200: objek Member
- 404: `"Member tidak ditemukan"`

### `GET /api/internal/member?batas=50&offset=0`

Daftar member untuk halaman member, urut terbaru. 200: `{ "data": [Member, ...], "total": 5 }`.

### `POST /api/internal/member`

```json
// request
{ "nama_pelanggan": "Komang Ayu Lestari", "no_telepon": "081277778888", "tanggal_lahir": "2001-05-17" }
```

`tanggal_lahir` boleh `null`. Server mengisi sendiri `nomor_member` (nomor berikutnya), `tanggal_daftar` (hari ini), `status_member` (`"aktif"`), dan `saldo_poin` (0).

- 201: objek Member
- 409: `"Nomor telepon sudah terdaftar"`
- 422: nama kosong, atau telepon bukan angka diawali `08`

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

`jenis_kelamin_sasaran`: `"Semua"`, `"Laki-laki"`, atau `"Perempuan"`. `status_produk`: `"Dijual"` atau `"Tidak Dijual"`.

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
- 422: field wajib kosong, harga negatif, atau `id_rentang_usia` tidak ada

### `PATCH /api/internal/produk/{id_produk}`

Kirim hanya field yang berubah. **SKU tidak bisa diubah** karena terikat dengan nama file gambar.

```json
{ "harga_jual": "1199000.00", "status_produk": "Tidak Dijual" }
```

- 200: objek Produk
- 404: produk tidak ada

Menonaktifkan produk = `PATCH` dengan `"status_produk": "Tidak Dijual"`. Produk tidak lagi muncul di katalog, tetapi riwayat transaksinya tetap utuh.

### `DELETE /api/internal/produk/{id_produk}` — hanya `owner`

Menghapus permanen produk yang **belum pernah punya stok maupun transaksi** (misalnya salah input).

- 204: terhapus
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

`id_lokasi` hanya dibaca untuk owner; untuk staff diisi dari token. `diperbarui_oleh` diisi server dari pengguna yang login.

- 201: objek Persediaan
- 409: `"Produk ini sudah ada di rak tersebut"`
- 422: angka negatif, atau `stok_disisihkan` > `stok_total`

### `PATCH /api/internal/persediaan/{id_persediaan}`

```json
{ "stok_total": 12, "stok_disisihkan": 2, "batas_stok_minimum": 3 }
```

- 200: objek Persediaan
- 403: persediaan di lokasi lain (untuk staff)
- 422: `stok_disisihkan` > `stok_total`, atau angka negatif

---

## 4. Laporan owner (No. 13) — peran: `owner`

Semua laporan hanya menghitung transaksi `status_transaksi = 'selesai'` yang tidak dihapus. Parameter `dari` dan `sampai` (format `YYYY-MM-DD`) opsional; keduanya inklusif. Parameter `id_lokasi` opsional untuk memilih satu toko.

### 4.1 `GET /api/internal/laporan/produk-terlaris?dari=&sampai=&batas=5`

```json
[
  { "id_produk": 2, "sku": "GP-078", "nama_produk": "Gunpla RX-78-2 High Grade", "jumlah_terjual": 7, "penjualan_kotor": "2450000.00" }
]
```

### 4.2 `GET /api/internal/laporan/penjualan?per=hari&dari=&sampai=`

`per`: `hari` atau `bulan`. Tanggal mengikuti `tanggal_pembayaran`.

```json
[
  { "periode": "2026-11-12", "jumlah_transaksi": 3, "penjualan_bersih": "498500.00" }
]
```

`penjualan_bersih` = jumlah `jumlah_pembayaran` (setelah semua potongan).

### 4.3 `GET /api/internal/laporan/kategori?dari=&sampai=`

```json
[
  { "nama_kategori": "Model Kit", "jumlah_terjual": 4, "penjualan_kotor": "4200000.00" }
]
```

Urut dari `penjualan_kotor` terbesar. `penjualan_kotor` = Σ `jumlah × harga_satuan`.

### 4.4 `GET /api/internal/laporan/stok-menipis?id_lokasi=`

Isinya sama dengan objek Persediaan yang `menipis = true`, urut dari selisih terkecil.

### 4.5 `GET /api/internal/laporan/pegawai?dari=&sampai=`

```json
[
  { "id_pengguna": 2, "nama_lengkap": "...", "jumlah_transaksi": 12, "penjualan_bersih": "3150000.00" }
]
```

Pegawai = pembuat nota (`created_by`).

Halaman owner menampilkan kelima laporan ini. Kalau desain halaman owner saat ini memakai laporan yang berbeda, sesuaikan salah satunya lalu kabari di grup.

---

## 5. Kasir (No. 11) — peran: `karyawan`, `owner` (DRAF)

Bagian ini mengikuti halaman Notion **Aturan Bisnis Kasir** dan baru final setelah aturan itu disetujui tim. Lokasi nota selalu lokasi karyawan yang login.

### Data pendukung

| Endpoint | Isi |
|---|---|
| `GET /api/internal/kasir/produk?cari=gundam` | Produk berstatus Dijual dengan stok tersedia > 0 di lokasi karyawan, beserta `id_persediaan`, `kode_rak`, `stok_tersedia`, `harga_jual`, `rentang_usia` |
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

`pelanggan` berisi objek Member atau `null` (nonmember). `pembayaran` terisi setelah nota selesai: `{ "id_metode_pembayaran", "nama_metode", "tanggal_pembayaran", "jumlah_pembayaran", "referensi_pembayaran" }`. Seluruh angka di `ringkasan` dihitung server; frontend hanya menampilkan.

### Alur endpoint

| Endpoint | Request | Kegunaan |
|---|---|---|
| `POST /api/internal/transaksi` | `{ "id_pelanggan": null }` | Buat nota draft. 201 |
| `GET /api/internal/transaksi/{id}` | – | Lihat nota |
| `PATCH /api/internal/transaksi/{id}` | `{ "id_pelanggan": 1 }` | Pasang/lepas member (`null` = nonmember) |
| `POST /api/internal/transaksi/{id}/baris` | `{ "id_persediaan": 2, "jumlah": 1, "usia_pengguna": 14, "potongan_per_produk": "0.00" }` | Tambah barang. 201 |
| `PATCH /api/internal/transaksi/{id}/baris/{no_baris}` | `{ "jumlah": 2 }` | Ubah jumlah/potongan |
| `DELETE /api/internal/transaksi/{id}/baris/{no_baris}` | – | Hapus barang |
| `PUT /api/internal/transaksi/{id}/promo/{id_promo}` | – | Pasang promo |
| `DELETE /api/internal/transaksi/{id}/promo/{id_promo}` | – | Lepas promo |
| `POST /api/internal/transaksi/{id}/selesaikan` | lihat di bawah | Bayar dan selesaikan |
| `POST /api/internal/transaksi/{id}/batalkan` | – | Batalkan draft |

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
- 200: objek Nota dengan `status_transaksi: "selesai"`.
- 409: `"Stok tidak cukup untuk GP-078"`, `"Nota sudah selesai"`, `"Nota belum berisi barang"`.
- 422: poin melebihi saldo atau batas, uang kurang dari total, referensi kosong untuk non-tunai.

Error umum untuk semua endpoint kasir: 404 nota tidak ada, 403 nota milik lokasi lain, 409 nota sudah tidak berstatus draft (untuk perubahan apa pun), 422 usia pengguna di luar rentang produk.
