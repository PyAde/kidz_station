# Frontend Kidz Station

Frontend memakai React JavaScript, Vite, Tailwind CSS v4, npm dan package-lock.json. Halaman awal sekarang menggunakan source **“Beranda interaktif RX-78 dan lokasi Bali”** dari ZIP Code Layer yang diberikan pengguna.

Alur publik: **beranda interaktif RX-78 + peta Bali 3D/2D → tombol Buka katalog → katalog → detail produk dan stok**. Tidak ada login pelanggan atau pembelian online.

## Menjalankan

Pilih perintah sesuai posisi terminal:

| Posisi terminal | Perintah dev |
| --- | --- |
| Root kdz_station | npm run dev --prefix frontend |
| Di dalam backend | npm run dev --prefix ../frontend |
| Di dalam frontend | npm run dev |

Buka **http://127.0.0.1:5173/#/** untuk beranda interaktif. Jika server dev sudah berjalan, muat ulang halaman tersebut.

Dari root repo:

```bash
npm ci --prefix frontend --cache /tmp/kdz-station-npm-cache
npm run check:assets --prefix frontend
npm run build --prefix frontend
npm run preview --prefix frontend -- --host 127.0.0.1 --port 4173
```

Build berada di frontend/dist/ dan diabaikan Git. Tidak ada dependency npm baru untuk 3D atau peta; source menggunakan renderer sendiri dan MapLibre 5.6.1 yang sudah disertakan ZIP. Tidak tersedia script lint/typecheck; build memeriksa JSX/CSS, dan skrip verifikasi aset memeriksa integritas sumber.

## Halaman

| Rute | Isi |
| --- | --- |
| `#/` | Beranda interaktif dengan RX-78, kategori, panduan kunjungan, dan peta Bali 3D/2D |
| `#/katalog` | Katalog produk dari API publik dengan pencarian, filter lokasi/kategori/usia, dan pengurutan |
| `#/produk/:id` | Detail produk dari API publik, termasuk harga dan stok per toko |
| `#/lokasi` | Peta interaktif dengan daftar lokasi toko dari API publik |
| `#/internal/login` | Login petugas lewat `POST /api/auth/login` |
| `#/internal/owner` | Dashboard Owner (perlu login peran `owner`) |
| `#/internal/karyawan` | Dashboard pegawai toko dan kasir (perlu login peran `karyawan`) |
| `#/internal/staff` | Dashboard staf persediaan (perlu login peran `staff`) |

Rute lama `#/pratinjau/<peran>/...` dialihkan ke `#/internal/<peran>/...`. Pengguna yang membuka dashboard peran lain diarahkan ke dashboard perannya. Token dan data pengguna disimpan di `sessionStorage` dan sesi diperiksa lewat `GET /api/auth/saya` saat halaman dimuat ulang. Backend memeriksa izin untuk setiap permintaan data internal.

Katalog dan lokasi membaca data dari API publik. Dashboard Owner, Staf, dan Kasir memakai API internal sesuai peran serta lokasi akun.

Halaman **Daftar nota** menampilkan hingga 20 nota terakhir yang dibuat atau dibuka pada sesi browser untuk lokasi kasir. Kasir dapat membuka nota lain dari tokonya melalui ID transaksi. Detail nota dibaca dari database. Daftar seluruh riwayat nota per toko belum tersedia.

## Source dan interaksi

- HomePage.jsx menyusun beranda asli Code Layer dan mengarahkan katalog ke rute lokal.
- components/visuals/Rx78Visual.jsx dan visuals/rx78/ memakai geometry, shader, rasterizer, kamera, warna dan pegas asli. Pointer, drag, tombol panah dan Home bekerja. Tombol jeda/aktifkan gerakan dihapus sesuai permintaan; animasi mengikuti preferensi reduced motion perangkat. Canvas 2D merender geometry yang sama ketika WebGL tidak tersedia.
- components/visuals/BaliMap.jsx dan visuals/bali/ memakai MapLibre lokal, style OpenFreeMap dan DEM Mapterhorn. Peta 3D menyalakan terrain/pitch; Peta 2D menonaktifkannya. Ada marker, pilihan area, overview dan pencarian Google Maps.
- Titik Denpasar/Kuta diambil persis dari stores.js, tetapi tetap **area contoh**. Alamat cabang dan jam buka belum dikonfirmasi; link Google Maps adalah pencarian, bukan alamat cabang resmi.
- Data peta, font glyph peta dan terrain membutuhkan jaringan HTTPS. Geometry kepala, SDK peta, font antarmuka, ikon dan fallback raster tersedia lokal.
- Listener, observer, timer, animation loop, marker/map/worker dan buffer/program/shader GPU dibersihkan ketika halaman dilepas.
- styles/interactive-home.css memberi lingkup pada CSS asli agar tidak mengubah katalog dan dashboard. src/styles/index.css tetap mengaktifkan Tailwind v4.
- docs/figma-code-layer/original/ menyimpan source asli tanpa perubahan. Konfigurasi TypeScript/pnpm di arsip tidak dipakai oleh aplikasi.

Modul di `src/services/` menghubungkan halaman React ke FastAPI. Saat pengembangan, proxy Vite meneruskan permintaan `/api` ke backend di port `8000`.

## Pemeriksaan dan dokumentasi

- [Inventaris aset](../docs/ASSETS_MANIFEST.json)
- [Panduan sumber, lisensi dan deployment](../docs/ASSETS_GUIDE.md)
- [Arsip source Code Layer dan adaptasinya](../docs/figma-code-layer/README.md)
- [Hasil build, render/interaksi dan screenshot](../docs/FRONTEND_VERIFICATION.md)
- [Instruksi proyek](../AGENTS.md)

Base Vite relatif dan rute hash mendukung hosting statis pada subfolder. Tidak ada kredensial atau konfigurasi database pada bundle frontend. Publikasi, commit dan push belum dilakukan.
