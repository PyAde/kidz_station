# Source asli beranda interaktif

Source diperoleh dari ZIP **Beranda interaktif RX-78 dan lokasi Bali.zip**, yang disimpan pengguna di folder Unduhan pada 15 November 2026. Asal desain: [Code Layer 362:3086](https://www.figma.com/design/C8iHjVcNehTlfPjPugqAW9/Kids_Station?node-id=362-3086).

`original/` menyimpan **21 file** tanpa perubahan: HTML, geometry, renderer Canvas 2D, renderer WebGL, motion, stores, CSS, package manifest, lockfile asli, konfigurasi Vite asli, dan sebelas file vendor. [SOURCE_MANIFEST.json](SOURCE_MANIFEST.json) mencatat ukuran dan SHA-256 ZIP serta setiap file. Pemeriksaan `npm run check:assets --prefix frontend` memastikan arsip tetap utuh.

Metadata lingkungan `.figma/`, `.mise.toml`, `.gitignore`, dan `.gitattributes` tidak diimpor atau dijalankan. `vite.config.ts` serta `pnpm-lock.yaml` hanya menjadi arsip sumber; aplikasi tetap memakai **JavaScript, npm, package-lock.json, dan frontend/vite.config.js**.

## Adaptasi yang dipakai aplikasi

| Source asli | Implementasi React |
| --- | --- |
| `geometry.js` | `frontend/src/visuals/rx78/geometry.js`; 49 mesh, 10.175 vertex, 19.474 segitiga. Vertex, normal, face, dan warna identik; hanya wrapper menjadi ES module. |
| `webgl.js` | `webglRenderer.js`; shader, kamera, pencahayaan dan triangulasi tetap; menambah disposal buffer/program/shader. |
| `renderer.js` | `softwareRenderer.js`; rasterizer geometry 3D asli, cache per canvas dan disposal. |
| `motion.js` | `motion.js` + `Rx78Visual.jsx`; konstanta pegas/gerak tetap, listener/observer/RAF dibersihkan saat unmount. Link katalog menjadi rute lokal. |
| `stores.js` | `visuals/bali/config.js`, `loadMapLibre.js`, `BaliMap.jsx`; titik area, query Maps, bounds, style, terrain dan label wilayah asli. |
| `index.html` | `HomePage.jsx`; susunan/copy beranda asli. Semua tombol katalog membuka `#/katalog`; tautan dalam halaman memakai scroll tanpa merusak router hash. |
| `style.css` | `styles/interactive-home.css`; selector diberi lingkup `.interactive-home` untuk mencegah benturan dengan katalog/dashboard. Nilai desain dipertahankan. |
| `vendor/` | `assets/interactive/`; library, CSS, font, SVG dan lisensi byte-identik dengan ZIP. |

Tidak diperlukan GLB, tekstur, HDR, decoder, atau Three.js untuk model ini. Model merupakan geometry procedural dan shader asli dari Code Layer, bukan gambar datar yang diberi gerak semu atau rekonstruksi baru.

Penyesuaian terrain: TileJSON Mapterhorn tidak menetapkan `maxzoom`, dan permintaan tile Bali z13 menghasilkan 404 dalam pengujian. Adaptasi membatasi **DEM ke zoom 12**, lalu MapLibre memperbesar DEM itu pada zoom jalan. Peta jalan tetap dapat diperbesar sampai 18. Endpoint, encoding Terrarium, ukuran tile 512, exaggeration 1,35, serta posisi area tidak diganti.

Peta 2D/3D MapLibre sama-sama memakai WebGL. Bila WebGL tidak tersedia, peta memakai pratinjau raster dan informasi area tetap dapat dipakai. Kepala RX-78 masih dapat dirender dari geometry melalui rasterizer Canvas 2D asli. Penanda Denpasar/Kuta berdekatan pada overview sesuai source; daftar area dan navigasi keyboard marker juga disediakan.

Source asli dapat dijadikan pembanding dengan melayani folder `original/` sebagai situs statis; jangan menjalankan konfigurasi/deploy Figma ke proyek. Skrip `frontend/scripts/verify-landing.mjs` menyiapkan server pembanding sementara tanpa mengubah arsip. Hasil render kepala posisi Home dibandingkan pada ukuran desktop dan mobile.

Lisensi MapLibre, font Nunito, dan ikon Phosphor disertakan sesuai ekspor. Source visual procedural mengikuti sumber pengguna; tidak ditambahkan klaim lisensi publik baru. Baca [panduan aset](../ASSETS_GUIDE.md) dan [hasil verifikasi](../FRONTEND_VERIFICATION.md).
