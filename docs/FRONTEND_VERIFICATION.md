# Verifikasi frontend dan source interaktif

Pemeriksaan terakhir: **15 November 2026**. Hasil di bawah berasal dari build produksi lokal. Source ZIP yang diberikan pengguna sudah menggantikan hambatan akses MCP sebelumnya.

Pembaruan tombol RX-78: tombol **Jeda gerakan/Aktifkan gerakan** dan CSS khususnya dihapus sesuai permintaan pengguna. Animasi, pointer, drag, panah, Home, dan preferensi reduced motion perangkat tetap memakai controller yang sama. Build, pemeriksaan aset, sintaks skrip pemeriksaan, dan `git diff --check` lulus setelah perubahan ini. Skrip `check:landing` kini memakai emulasi preferensi reduced motion untuk membekukan snapshot. Pemeriksaan browser belum diulang karena modul Playwright belum tersedia pada lingkungan sesi ini; laporan dan screenshot di bawah adalah bukti run sebelumnya yang masih menampilkan tombol.

## Hasil pemeriksaan

| Pemeriksaan | Hasil |
| --- | --- |
| npm run build --prefix frontend | Lulus; 67 module diproses; JavaScript/Vite/Tailwind v4 tetap |
| npm run check:assets --prefix frontend | Lulus; 62 berkas aset/library/lisensi, 21 file source asli, hash/format/callsite |
| Geometry RX-78 | Seluruh vertex, normal, face dan warna dari 49 mesh sama dengan geometry.js asli |
| Snapshot kepala posisi Home | PNG canvas identik byte demi byte dengan source asli pada desktop dan mobile |
| Interaksi WebGL | Pointer/drag mouse, drag sentuh, panah, Home, jeda/aktifkan gerak lulus |
| Peta hidup | Vector tile dan DEM benar-benar dimuat; source terrain, mode 2D/3D, marker, overview, area dan query Maps diuji |
| Fallback | Software rasterizer, reduced motion, WebGL context loss, peta tanpa WebGL, dan jaringan peta gagal lulus |
| Lifecycle | RAF berhenti dan MapLibre.remove dipanggil setelah berpindah ke katalog |
| 16 tampilan umum | Delapan halaman desktop + mobile lulus; pencarian/filter/urutan, login stub, dashboard dan detail tetap bekerja |
| Hosting subfolder /kidz/ | JS/CSS/font, renderer WebGL, SDK MapLibre lokal, gambar dan navigasi hash lulus tanpa rewrite |
| Dependency | Enam dependency awal tetap; tidak ada dependency runtime baru |
| Notice lisensi | public/THIRD_PARTY_NOTICES.txt tersedia byte-identik dalam dist/ |
| Sintaks/whitespace | node --check untuk skrip/config serta git diff --check lingkup frontend/docs/AGENTS.md lulus |

Tidak ada script lint/typecheck di proyek; pemeriksaan itu tidak diklaim telah dijalankan. Backend, SQL, TLS, database dan pekerjaan ORM tidak disentuh oleh tugas frontend ini.

## Bukti render dan sumber

[Report interaktif](interactive-preview/report.json) mencatat hasil browser dan perbandingan asli/adaptasi. Source HTML/JS ZIP dilayani melalui server statis sementara untuk pembanding. Tidak dijalankan script deployment Figma atau konfigurasi build aslinya.

Screenshot Code Layer melalui MCP tetap gagal, tetapi isi source sekarang tersedia langsung melalui ZIP pengguna. Referensi beranda interaktif adalah source ekspor tersebut. Hasil visual juga ditinjau terhadap screenshot source lokal.

| Bagian | Desktop | Mobile |
| --- | --- | --- |
| Hero React | [Screenshot](interactive-preview/desktop-hero.png) | [Screenshot](interactive-preview/mobile-hero.png) |
| Hero source asli | [Screenshot](interactive-preview/desktop-original-hero.png) | [Screenshot](interactive-preview/mobile-original-hero.png) |
| Kepala depan React | [Screenshot](interactive-preview/desktop-head-front.png) | [Screenshot](interactive-preview/mobile-head-front.png) |
| Kepala depan asli | [Screenshot](interactive-preview/desktop-original-head.png) | [Screenshot](interactive-preview/mobile-original-head.png) |
| Kepala diputar | [Screenshot](interactive-preview/desktop-head-turned.png) | [Screenshot](interactive-preview/mobile-head-turned.png) |
| Drag | [Screenshot](interactive-preview/desktop-head-drag.png) | [Screenshot](interactive-preview/mobile-head-drag.png) |
| Peta 2D | [Screenshot](interactive-preview/desktop-map-2d.png) | [Screenshot](interactive-preview/mobile-map-2d.png) |
| Peta 3D | [Screenshot](interactive-preview/desktop-map-3d.png) | [Screenshot](interactive-preview/mobile-map-3d.png) |
| Beranda lengkap setelah memilih area | [Screenshot](interactive-preview/desktop-landing-full.png) | [Screenshot](interactive-preview/mobile-landing-full.png) |

Pengujian kepala: desktop 1512 × 982, canvas 600 × 566; mobile 390 × 844, canvas 356 × 292. Kedua canvas memiliki hash PNG sama dengan referensi masing-masing setelah gerak dijeda dan Home ditekan. Ini membuktikan render kepala pada posisi tersebut; **bukan klaim bahwa seluruh halaman atau semua frame animasi identik piksel**.

49 mesh memuat 10.175 vertex dan 19.474 segitiga. Pemeriksaan geometry menguji data sepenuhnya, bukan hanya jumlah mesh atau gambar preview.

Pengujian peta memastikan respons HTTP 200 untuk vector tile dan DEM (pada run terakhir: 12+12 tile desktop, 4+4 mobile saat pencatatan), source bali-terrain terpasang, dan query elevasi pada anchor Bangli asli menghasilkan nilai positif. Nilai query itu hanya diagnostik DEM, bukan data cabang atau pengukuran ketinggian resmi.

Peta 2D benar-benar menghapus terrain dan mengembalikan pitch ke 0; mode 3D memasang DEM dengan exaggeration 1,35 dan pitch lebih dari 45. Daftar area, marker melalui keyboard, reset Seluruh Bali, dan query pencarian Google Maps diuji.

## Fallback dan cleanup

- [Software renderer RX-78](interactive-preview/mobile-software-fallback.png): WebGL dimatikan dan reduced motion aktif. Geometry tetap dirasterisasi oleh source Canvas 2D; terukur 34.716 pixel tidak transparan. Tidak ada gambar yang disamarkan menjadi model.
- [Peta tanpa WebGL](interactive-preview/mobile-no-webgl-full.png): raster dan informasi area tetap dapat digunakan.
- [Jaringan peta gagal](interactive-preview/map-network-error.png): style/terrain sengaja digagalkan; fallback raster, panel area dan link Maps tetap tersedia.
- Context WebGL kepala sengaja dihilangkan; React mengganti canvas dan beralih ke renderer software, kemudian katalog tetap terbuka.
- Setelah pindah ke katalog, penghitung requestAnimationFrame aktif kembali 0. Semua instance MapLibre yang dibuat tercatat dipanggil remove.
- Marker Denpasar/Kuta berdekatan pada overview sesuai source. Pengujian memakai keyboard untuk marker serta tombol daftar area yang tidak saling menutupi.
- Tidak ada page error, console error, atau HTTP error pada run normal terakhir. Request tile dengan ERR_ABORTED tercatat ketika kamera berubah atau halaman dilepas; ini pembatalan yang diharapkan, bukan unduhan yang diam-diam diganti dengan gambar preview.

Ditemukan 404 terrain z13 pada run awal. TileJSON tidak membatasi maxzoom; adaptasi kini membatasi permintaan DEM ke z12 dan memperbesarnya pada zoom jalan. Run akhir tidak lagi menghasilkan HTTP error. Perubahan ini dijelaskan pada [panduan source](figma-code-layer/README.md).

## Halaman umum

[Report 16 tampilan](frontend-preview/report.json) memeriksa desktop 1536/1440 px dan mobile 390 × 844 px. Tidak ada overflow horizontal, aset hilang, error console, HTTP gagal, atau request gagal yang tidak diharapkan pada alur yang diperiksa. Pembatalan tile karena navigasi tidak dianggap kegagalan.

| Halaman | Desktop | Mobile |
| --- | --- | --- |
| Beranda | [Screenshot](frontend-preview/desktop-home.png) | [Screenshot](frontend-preview/mobile-home.png) |
| Katalog | [Screenshot](frontend-preview/desktop-catalog.png) | [Screenshot](frontend-preview/mobile-catalog.png) |
| Detail produk | [Screenshot](frontend-preview/desktop-product.png) | [Screenshot](frontend-preview/mobile-product.png) |
| Lokasi | [Screenshot](frontend-preview/desktop-locations.png) | [Screenshot](frontend-preview/mobile-locations.png) |
| Login internal | [Screenshot](frontend-preview/desktop-login.png) | [Screenshot](frontend-preview/mobile-login.png) |
| Owner | [Screenshot](frontend-preview/desktop-owner.png) | [Screenshot](frontend-preview/mobile-owner.png) |
| Pegawai | [Screenshot](frontend-preview/desktop-employee.png) | [Screenshot](frontend-preview/mobile-employee.png) |
| Staf persediaan | [Screenshot](frontend-preview/desktop-staff.png) | [Screenshot](frontend-preview/mobile-staff.png) |

Interaksi umum yang tetap lulus: pencarian enam produk menjadi dua Gundam, hasil kosong/reset, filter Kuta menjadi tiga produk, urutan harga, dialog filter/Escape, perubahan panel area, lihat password, login belum tersambung tanpa pengiriman kredensial, dashboard preview, produk tidak ditemukan, zoom gambar desktop, dan fokus bagian stok.

## Menjalankan pemeriksaan ulang

Dari root repo; Playwright dapat dipasang di /tmp sehingga tidak menambah dependency aplikasi:

```bash
npm install --prefix /tmp/kidz-station-browser-tools --cache /tmp/kdz-station-npm-cache --no-audit --no-fund playwright
npm run check:assets --prefix frontend
npm run build --prefix frontend
PLAYWRIGHT_MODULE=/tmp/kidz-station-browser-tools/node_modules/playwright/index.mjs npm run check:landing --prefix frontend
START_PREVIEW=1 PLAYWRIGHT_MODULE=/tmp/kidz-station-browser-tools/node_modules/playwright/index.mjs node frontend/scripts/verify-browser.mjs
```

Skrip menjalankan lalu menutup Vite preview/Chrome. Port 4173 harus kosong. Hasil default berada di /tmp/kidz-station-interactive dan /tmp/kidz-station-preview; salinan run terakhir disimpan pada direktori screenshot yang ditautkan di atas.

Browser pengujian adalah Chrome 154.0.8037.57 headless dengan SwiftShader untuk menjalankan API/shader WebGL. Ini **bukan pengujian performa GPU perangkat fisik**. Pengujian hidup menggunakan jaringan ke penyedia peta asli; kasus gagal jaringan dibuat terpisah. Observer pada constructor MapLibre hanya merekam instance/remove untuk audit; peta, tile dan geometry tidak dimock pada alur normal.

Dalam sandbox sesi ini, pembukaan port dan proses Chrome memerlukan izin lingkungan. Preview pengujian ditutup pada akhir run; jalankan npm run dev sesuai README untuk membuka kembali website.

## Batas tersisa

1. API katalog, stok, lokasi, dan autentikasi belum terhubung. Data transaksi/dashboard hanya contoh; tidak ada verifikasi izin atau transaksi database dari UI ini.
2. Alamat cabang/jam operasional belum dikonfirmasi. Koordinat source tetap area contoh; link Maps berupa pencarian.
3. Performa perangkat fisik, Safari/Firefox, seluruh ukuran layar, pembaca layar dan hosting produksi belum diuji. Tidak ada jaminan FPS tertentu atau ketersediaan layanan peta.
4. Belum ada lisensi publik tambahan untuk semua foto/merek/source geometry. Teks lisensi vendor yang tersedia sudah disimpan dan dimasukkan ke build.
5. Source utama RX-78/peta sudah lengkap untuk implementasi ini; tidak ada GLB/tekstur yang perlu ditunggu karena source memang procedural.
6. Commit, push, publikasi dan perubahan backend tidak dilakukan. Pengguna melanjutkan pekerjaan backend secara terpisah; perubahan tersebut dipertahankan. README root memiliki penanda konflik historis dan tidak diedit dalam tugas ini.
