# Aset dan integrasi frontend Kidz Station

Status 15 November 2026: source Code Layer berhasil diperoleh dari ZIP pengguna dan diadaptasi ke React. **Beranda pertama sekarang memuat kepala RX-78 3D serta peta Bali yang dapat berpindah mode 3D/2D**, dengan tombol menuju katalog lokal.

## Sumber yang disimpan

1. kidz_station_assets_figma.zip: 31 aset gambar/SVG dari paket awal. Checksum cocok manifest arsip. Empat dokumen aslinya tetap berada di docs/assets-figma/.
2. Ekspor Figma terbaru: ilustrasi komik beranda/login, peta raster desktop/mobile, gambar sumber latar/Nissan/Falcon, dan enam SVG mask/garis panel.
3. Font variabel Roboto dan Nunito resmi dari Google Fonts beserta SIL OFL, yang dipakai bagian katalog/dashboard.
4. **Beranda interaktif RX-78 dan lokasi Bali.zip**: source Code Layer 362:3086. Dua puluh satu file asli disimpan tanpa perubahan dalam [arsip source](figma-code-layer/README.md). Vendor font Nunito WOFF2, lima SVG, MapLibre JS/CSS dan tiga lisensi disimpan lokal untuk runtime.

[ASSETS_MANIFEST.json](ASSETS_MANIFEST.json) mencatat **62 berkas aset/library/stylesheet/lisensi**, termasuk 54 visual/font; 24 berkas mempunyai callsite langsung. Varian sumber/arsip tidak ditampilkan sekaligus. [SOURCE_MANIFEST.json](figma-code-layer/SOURCE_MANIFEST.json) mencatat SHA-256 ZIP dan 21 source asli. Tidak disimpan URL aset Figma sementara atau token unduhan.

## Struktur

```text
frontend/src/assets/
  branding/, icons/, fonts/     Logo, ikon dan font aplikasi sebelumnya
  interactive/                 Vendor asli Code Layer + lisensi
  images/hero/                 RX-78/Megazord/R34/Falcon, komposisi dan fallback
  images/products/             Foto asli dan varian ekspor kartu
  images/maps/                 Fallback peta desktop/mobile
  images/sources/              Latar dan gambar sumber
  vectors/comic/, extras/       Mask, outline dan arsip lain
frontend/src/visuals/
  rx78/                        Geometry, WebGL, software renderer, motion
  bali/                        Konfigurasi asli area/peta, pemuat SDK lokal
frontend/src/components/visuals/
  Rx78Visual.jsx, BaliMap.jsx   Lifecycle React dan kontrol
frontend/src/styles/
  interactive-home.css         CSS source yang diberi lingkup
  index.css, tokens.css         Tailwind v4 dan tema katalog/dashboard
docs/figma-code-layer/
  original/                    21 source asli tanpa perubahan
  SOURCE_MANIFEST.json         Hash dan provenance
```

## Kepala RX-78

Model dibuat **procedural melalui JavaScript**, bukan GLB/glTF atau gambar datar. Geometry asli terdiri atas 49 mesh, 10.175 vertex, dan 19.474 segitiga, termasuk permukaan luar/dalam helm yang berongga. Tidak ada tekstur, material eksternal, HDR atau decoder yang diperlukan.

Adaptasi geometry hanya mengganti wrapper global menjadi ES module. Verifikasi membandingkan seluruh vertex, normal, face dan warna dengan eksekusi source asli. Kamera, skala, shader, key/fill light, specular, dan konstanta pegas/idle dipertahankan.

Kontrol: ikuti pointer, drag untuk memutar, panah untuk mengubah sudut, dan Home untuk reset. Tombol jeda/aktifkan gerakan dihapus sesuai permintaan pengguna. Gerak mengikuti preferensi reduced motion perangkat, serta berhenti saat tab tersembunyi atau kepala keluar viewport.

WebGL menjadi renderer utama. Jika tidak tersedia atau context hilang, rasterizer **geometry 3D yang sama melalui Canvas 2D** digunakan. PNG hanya dipakai jika semua renderer gagal; statusnya menyatakan pratinjau statis. Pixel ratio dibatasi 2 untuk WebGL, sedangkan software renderer membatasi resolusi dan frekuensi gambar seperti source asli.

Disposal menghentikan RAF, melepas listener dan observer, menghapus buffer/program/shader, serta melepas context setelah canvas terlepas. Cache software bersifat per canvas dan dilepas. React StrictMode tidak menyisakan renderer atau listener ganda.

## Peta Bali 3D/2D

Source asli memakai **MapLibre GL JS 5.6.1** yang sudah dibundel di ZIP. Bundle dimuat sekali dari import URL Vite lokal, tanpa CDN atau dependency npm tambahan.

Konfigurasi asli:

| Bagian | Sumber/nilai |
| --- | --- |
| Style | https://tiles.openfreemap.org/styles/liberty |
| Terrain TileJSON | https://tiles.mapterhorn.com/tilejson.json |
| DEM | Terrarium, tile 512, exaggeration 1,35 |
| Bounds Bali | [114.43, -8.88] sampai [115.74, -8.00] |
| Area Denpasar | [115.2167, -8.6705] |
| Area Kuta | [115.172, -8.722] |
| Pilihan 3D | Terrain aktif, pitch 48; overview pitch 46 |
| Pilihan 2D | Terrain nonaktif, pitch/bearing 0 |
| Label tambahan | Delapan anchor nama kabupaten dari stores.js; bukan poligon batas administratif |

Posisi, bounds, warna marker, label dan query Google Maps diambil dari stores.js. **Titik itu area contoh**, bukan koordinat cabang yang sudah diverifikasi. Alamat lengkap dan jam buka tetap belum dikonfirmasi. Tautan Google Maps menampilkan hasil pencarian toko sesuai source; tidak disebut sebagai petunjuk ke cabang resmi.

Kedua mode MapLibre membutuhkan WebGL. Jika WebGL atau jaringan gagal, pratinjau raster disediakan dan panel area tetap berfungsi. Map hanya dimuat ketika mendekati viewport. Unmount menghentikan timer/observer, menghapus marker/listener dan memanggil map.remove() untuk membersihkan map/worker.

Perbaikan integrasi: metadata TileJSON tidak memuat maxzoom dan tile Bali z13 menghasilkan 404 pada pengujian. DEM dibatasi pada **z0–12**, kemudian diperbesar oleh MapLibre saat pengguna memperbesar jalan hingga zoom 18. Endpoint dan bentuk relief tidak diganti dengan sumber lain. Lihat [data access Mapterhorn](https://mapterhorn.com/data-access/) untuk pembagian data global z0–12 dan cakupan resolusi lebih tinggi yang terbatas.

Library, CSS, ikon, font antarmuka dan fallback disimpan di repo. **Style, glyph, sprite, vector tile, dan terrain tetap layanan jaringan**; tidak diunduh massal atau dijanjikan tersedia offline. Atribusi OpenStreetMap/OpenMapTiles, OpenFreeMap, MapLibre dan Mapterhorn dipertahankan. Ikuti [OpenFreeMap](https://openfreemap.org/quick_start/), [MapLibre terrain](https://maplibre.org/maplibre-gl-js/docs/examples/3d-terrain/), dan [atribusi Mapterhorn](https://mapterhorn.com/attribution/) untuk ketentuan/sumber terkait.

## Halaman dan data

| Rute | Implementasi |
| --- | --- |
| #/ | Beranda interaktif asli sebelum katalog |
| #/katalog | Enam produk contoh; pencarian/filter/urutan dan hasil kosong |
| #/produk/:id | Foto, harga, usia dan stok contoh per toko |
| #/lokasi | Komponen peta interaktif yang sama dengan panel area |
| #/internal/login | UI login petugas tanpa API |
| #/pratinjau/owner, karyawan, staff | Tiga dashboard contoh dari Figma |

Tombol katalog yang semula membuka prototipe Figma sekarang menuju #/katalog. Navigasi lokasi dalam beranda melakukan scroll tanpa mengubah fragment router menjadi halaman yang tidak dikenal. Tidak ada login pelanggan, keranjang, checkout atau pembayaran online.

Data katalog/dashboard belum tersambung ke API. Nilai stok null tetap “Belum ada data”, bukan nol. Source portal operasional, AuthContext/RequireAuth dan service masih kerangka; pilihan dashboard pratinjau tidak membuat sesi atau izin. Backend/Aiven/SQL/ORM tidak diubah.

## Lisensi dan optimasi

- MapLibre: BSD 3-Clause beserta notice dependency; teks utuh di assets/interactive/MAPLIBRE-LICENSE.txt.
- Font Nunito Code Layer: SIL OFL; teks dari ZIP di NUNITO-LICENSE.txt. Font ini dipakai beranda dan berbeda dari TTF Google Fonts yang sebelumnya dipasang.
- Ikon Phosphor Code Layer: MIT; teks di PHOSPHOR-LICENSE.txt.
- Roboto/Nunito TTF: SIL OFL; teks tersedia di assets/fonts/.
- Foto, merek, logo dan source geometry pengguna mengikuti sumber desain. Belum ada lisensi publik tambahan untuk semua materi tersebut; paket tidak memberikan hak baru atas merek/karakter.
- Gabungan teks lisensi vendor disertakan pada frontend/public/THIRD_PARTY_NOTICES.txt dan otomatis tersedia dalam dist saat build.
- PNG/JPEG/SVG sumber dipertahankan. Satu latar berakhiran URL png ternyata JPEG; nama lokal green-city.jpg mengikuti format asli.
- Kepala tidak memerlukan unduhan model besar. Source font beranda WOFF2 sekitar 39 KB; MapLibre JS sekitar 939 KB dimuat saat map diperlukan. Halaman memakai lazy import, dan gambar katalog lazy loading.
- Arsip, konfigurasi TypeScript serta lockfile pnpm asli tidak menjadi konfigurasi/dependency aplikasi. Frontend tetap JavaScript/npm/Tailwind v4.

## Menjalankan dan deployment

Dari root kdz_station:

```bash
npm run dev --prefix frontend
npm run check:assets --prefix frontend
npm run build --prefix frontend
npm run preview --prefix frontend -- --host 127.0.0.1 --port 4173
```

Dari folder backend, gunakan **npm run dev --prefix ../frontend**. Buka http://127.0.0.1:5173/#/ untuk halaman depan.

Publikasikan hanya frontend/dist/ setelah instruksi deployment terpisah. Base Vite relatif, rute hash, dan import URL Vite mendukung subfolder. Tidak ada path absolut komputer, localhost, URL aset sementara atau kredensial database pada kode aplikasi. Tidak diperlukan variabel VITE_* untuk integrasi ini.

Beranda RX-78 dapat berjalan dari aset lokal, sedangkan peta hidup membutuhkan HTTPS ke penyedia data. Hosting harus mengizinkan WebGL, worker blob MapLibre, dan permintaan jaringan tersebut jika menerapkan CSP. Lisensi/notice vendor tetap disertakan ketika menyiapkan distribusi.

[Hasil pengujian dan batasnya](FRONTEND_VERIFICATION.md) memisahkan render/interaksi yang sudah terbukti dari integrasi API dan perangkat yang belum diuji. Tidak ada source 3D utama yang masih menunggu ekspor.
