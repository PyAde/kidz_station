# Frontend Kidz Station

Frontend memakai **React + Vite dengan JavaScript** (`.js` dan `.jsx`), **Tailwind CSS v4**, npm, dan `package-lock.json`. Satu frontend disiapkan untuk website publik dan portal internal.

**Tahap saat ini adalah setup alat dan kerangka file.** File HTML dan JavaScript/JSX aplikasi hanya berisi komentar tentang fungsinya. Pengecualian hanya konfigurasi npm/Vite dan aktivasi Tailwind pada stylesheet. Belum ada komponen React, tampilan, routing, autentikasi, pemanggilan API, data dummy, atau CSS desain. Frontend belum berfungsi sebagai aplikasi.

| Alat | Fungsi dalam proyek |
| --- | --- |
| React dan React DOM | Nantinya menyusun komponen antarmuka dan menampilkannya di browser. Belum ada proses render React. |
| Vite dan plugin React | Memproses JavaScript/JSX, menyediakan server pengembangan, dan membuat build. |
| Tailwind CSS dan plugin Vite | Memproses utility CSS dari class yang digunakan pada sumber aplikasi. Plugin dan import sudah disiapkan, tetapi belum ada desain atau pemakaian pada halaman. |
| npm | Memasang dependency, menjalankan script, dan menjaga versi melalui `package-lock.json`. |

## Susunan dan fungsi file

Semua path berikut relatif terhadap folder `frontend/`. Tanggung jawab pada tabel adalah tujuan saat implementasi nanti.

| File atau kelompok folder | Fungsi dan hubungan |
| --- | --- |
| `index.html`, `src/main.jsx`, `src/App.jsx` | Urutan entry: dokumen HTML Vite → pintu masuk React → akar aplikasi. Nantinya menghubungkan router, context, dan styling. Saat ini belum ada elemen HTML, script pemuat, atau proses render React. |
| `src/routes/` | `AppRouter.jsx` untuk susunan rute publik/internal; `RequireAuth.jsx` untuk pemeriksaan akses antarmuka internal dengan status dari `AuthContext`. |
| `src/layouts/` | `PublicLayout.jsx` untuk susunan halaman publik dan navbar; `InternalLayout.jsx` untuk susunan portal internal dan sidebar. |
| `src/components/common/` | `Button.jsx`, `Input.jsx`, dan `LoadingState.jsx` untuk komponen bersama yang nantinya digunakan halaman sesuai kebutuhan. |
| `src/components/navigation/` | `PublicNavbar.jsx` untuk navigasi pengunjung; `InternalSidebar.jsx` untuk navigasi akun internal sesuai izin. |
| `src/pages/public/` | `HomePage.jsx`, `CatalogPage.jsx`, `ProductDetailPage.jsx`, dan `StoreLocationsPage.jsx` untuk beranda, katalog, detail produk beserta stok per toko, serta lokasi toko aktif. |
| `src/pages/internal/LoginPage.jsx` | Satu halaman login untuk seluruh akun internal melalui `authService` dan `AuthContext`. |
| `src/pages/internal/owner/` | `OwnerDashboardPage.jsx` untuk ringkasan usaha Owner sesuai izin backend. |
| `src/pages/internal/employee/` | `EmployeeDashboardPage.jsx` untuk Pegawai toko dengan nilai peran backend `karyawan`. |
| `src/pages/internal/staff/` | `InventoryDashboardPage.jsx` untuk Staf persediaan dengan nilai peran backend `staff`. |
| `src/pages/internal/transactions/` | `TransactionListPage.jsx`, `TransactionDetailPage.jsx`, dan `TransactionDraftPage.jsx` untuk daftar, detail, serta pembuatan/kelanjutan draft penjualan di toko. Halaman dipakai bersama sesuai izin. |
| `src/pages/internal/inventory/` | `InventoryListPage.jsx` untuk daftar persediaan bersama sesuai peran dan lokasi yang diizinkan. |
| `src/services/` | `apiClient.js` untuk komunikasi HTTP bersama; `catalogService.js` untuk data publik termasuk lokasi dan stok; `authService.js` untuk autentikasi internal; `inventoryService.js` dan `transactionService.js` untuk operasi internal terkait. Semua belum berisi fungsi atau request. |
| `src/context/` | `AuthContext.jsx` untuk berbagi status akun internal dan peran yang diperoleh dari backend. Belum ada pengelolaan sesi. |
| `src/styles/` | `index.css` mengaktifkan Tailwind dengan `@import "tailwindcss";`. `tokens.css` masih komentar untuk nilai desain bersama yang kelak ditentukan. Belum ada styling desain. |
| `src/assets/images/`, `src/assets/icons/` | Tempat aset gambar dan ikon yang disepakati. Keduanya masih kosong dan memakai `.gitkeep` agar tercatat di Git. |

`.gitkeep` pada `src/` sudah dihapus karena folder tersebut memiliki file sumber. Tidak ada duplikasi halaman transaksi dan persediaan untuk setiap peran.

## Hubungan dengan backend Python

Alur yang dituju saat fitur diimplementasikan:

```text
Halaman React → service fitur → apiClient → API FastAPI → MySQL
Halaman React ← service fitur ← apiClient ← respons API
```

Frontend mengurus tampilan dan interaksi browser. Backend Python mengurus validasi, autentikasi, peran/lokasi, aturan bisnis, dan akses MySQL melalui SQLAlchemy sinkron serta PyMySQL. Frontend tidak terhubung langsung ke database dan tidak menyimpan kredensial database.

Contohnya, halaman detail produk nantinya meminta data melalui `catalogService`. Backend mengembalikan data publik produk berstatus `Dijual` dan stok tersedia per toko aktif, dengan stok seluruh rak toko dijumlahkan. Stok gudang dan data rahasia internal tidak menjadi data publik. Kontrak API dan endpoint untuk alur ini belum diimplementasikan.

`AuthContext.jsx` dan `RequireAuth.jsx` baru tempat belajar berikutnya. Keberadaan file tersebut belum memberikan keamanan. Peran nantinya berasal dari akun yang diverifikasi backend setelah login; pilihan peran di browser tidak memberikan hak akses. Backend tetap harus memeriksa peran, lokasi, dan objek pada setiap request internal. Mekanisme sesi belum ditentukan pada kerangka ini.

## Ruang lingkup

- Website publik menyediakan beranda, katalog, detail produk, lokasi toko, dan stok per toko tanpa login pelanggan.
- Portal internal memiliki satu login serta dashboard Owner, Pegawai toko, dan Staf persediaan.
- Halaman transaksi dan persediaan digunakan bersama sesuai izin backend; lokasi pegawai mengikuti penempatan akun.
- Penjualan berlangsung di toko fisik. Website tidak menyediakan keranjang, checkout, pembayaran online, atau pengiriman.

## Urutan belajar dan pengisian implementasi

Urutan ini merupakan panduan setelah ada permintaan implementasi, bukan daftar fitur yang sudah selesai.

1. `index.html` → `src/main.jsx` → `src/App.jsx`: pahami alur Vite memuat React, lalu isi entry aplikasi dan hubungkan stylesheet pada tahap yang disepakati. Script npm sudah tersedia; pengisian entry belum dikerjakan pada setup ini.
2. `src/styles/tokens.css` → `src/styles/index.css`: tentukan nilai desain bersama berdasarkan identitas dan frame Figma yang disepakati, lalu gunakan Tailwind secara bertahap. Import Tailwind yang sudah ada tidak berarti desain selesai.
3. `src/components/common/`: isi komponen yang dibutuhkan oleh halaman pertama, termasuk label input dan umpan balik pemuatan.
4. `src/components/navigation/PublicNavbar.jsx` → `src/layouts/PublicLayout.jsx` → `src/routes/AppRouter.jsx`: susun navigasi, layout, dan rute publik. Pilihan library routing dibahas ketika mulai dibutuhkan.
5. `src/pages/public/HomePage.jsx` → `CatalogPage.jsx` → `ProductDetailPage.jsx` → `StoreLocationsPage.jsx`: pelajari satu halaman setiap tahap, dengan keadaan loading, kosong, gagal, dan data tidak ditemukan sesuai kebutuhannya.
6. `src/services/apiClient.js` → `catalogService.js`: setelah kontrak API publik disepakati dan backend tersedia, sambungkan halaman publik ke data sebenarnya. Koneksi halaman belum dianggap selesai sebelum alur ini diuji.
7. `src/services/authService.js` → `src/context/AuthContext.jsx` → `src/pages/internal/LoginPage.jsx` → `src/routes/RequireAuth.jsx`: isi alur login internal sesuai mekanisme backend yang disepakati, lalu hubungkan rute internal pada `AppRouter.jsx`.
8. `src/components/navigation/InternalSidebar.jsx` → `src/layouts/InternalLayout.jsx` → dashboard per peran: gunakan status akun backend untuk navigasi internal dan uji pembatasan akses bersama backend.
9. `src/services/inventoryService.js` → halaman persediaan; `src/services/transactionService.js` → halaman transaksi: hubungkan data dan aksi bersama sesuai izin. Aturan poin, promo, pembayaran, dan finalisasi perlu dipastikan sebelum fitur terkait diisi. Perhitungan resmi dan perubahan stok dilakukan backend.
10. Periksa integrasi API, izin, penanganan kegagalan, dan tampilan komputer/ponsel setelah bagian terkait diimplementasikan.

## Dependency dan konfigurasi

Versi Node.js yang diperiksa adalah **26.13.0**, sesuai `.nvmrc`; npm **12.2.1**, sesuai `packageManager`. Manifest mensyaratkan Node.js `>=22.12.0` dan npm `>=10`. Proyek memakai ES modules (`type: module`) dan JavaScript, tanpa konfigurasi TypeScript.

| Dependency langsung | Versi | Kelompok |
| --- | --- | --- |
| `react`, `react-dom` | 19.3.1 | `dependencies`; dipertahankan |
| `vite` | 8.3.8 | `devDependencies`; dipertahankan |
| `@vitejs/plugin-react` | 6.3.0 | `devDependencies`; dipertahankan |
| `tailwindcss`, `@tailwindcss/vite` | 4.3.5 | `devDependencies`; ditambahkan untuk styling/build |

Versi langsung dikunci di manifest dan dependency turunannya pada `package-lock.json`. Tidak dipasang library routing, tabel, grafik, state management, form, atau animasi.

`vite.config.js` mempertahankan plugin React dan menambahkan `tailwindcss()` dari `@tailwindcss/vite`. Server lokal tetap pada `127.0.0.1:5173` dengan port tetap. Root Vite tetap folder `frontend/`, dengan entry HTML standar `index.html`; tidak ada proyek kedua atau generator ulang.

Setup mengikuti [dokumentasi resmi Tailwind v4 untuk Vite](https://tailwindcss.com/docs/installation/using-vite): plugin Vite dan `@import "tailwindcss";` di `src/styles/index.css`. Setup ini tidak membutuhkan `tailwind.config.js`, `postcss.config.js`, pemasangan langsung PostCSS/Autoprefixer, atau perintah `tailwindcss init`. Directive `@tailwind base`, `@tailwind components`, dan `@tailwind utilities` berasal dari v3 dan tidak digunakan; lihat [panduan perubahan v4](https://tailwindcss.com/docs/upgrade-guide#removed-tailwind-directives).

`index.html` belum memiliki elemen root atau script pemuat; `src/main.jsx` belum melakukan render atau mengimpor stylesheet. Karena itu, konfigurasi Tailwind sudah siap diproses alat, tetapi belum terhubung ke aplikasi. `tokens.css` tetap komentar tanpa nilai desain.

Belum diperlukan `.env.example` frontend karena pemanggilan API belum diimplementasikan dan alamat dasarnya belum dipakai. Jika nanti disiapkan, environment frontend hanya berisi informasi publik, misalnya alamat dasar API. URL database, password Aiven, sertifikat, dan rahasia backend tetap di sisi backend.

## Perintah dan prasyarat

Jalankan dari folder **`kdz_station/frontend`**. Gunakan Node/npm sesuai versi di atas dan pasang dependency yang terkunci:

```bash
npm ci --cache /tmp/kdz-station-npm-cache
```

Instalasi memerlukan akses registry npm atau cache yang lengkap. Untuk memeriksa instalasi dan sintaks konfigurasi:

```bash
npm ls --depth=0
node --check vite.config.js
```

| Perintah | Fungsi dan batas saat ini |
| --- | --- |
| `npm run dev` | Menjalankan server Vite. Dependency harus terpasang dan port 5173 tersedia. Server alat dapat berjalan, tetapi belum menampilkan aplikasi React karena entry hanya komentar. |
| `npm run build` | Membuat hasil build pada `dist/`. Saat ini dapat menghasilkan HTML kerangka saja; keberhasilan build tidak membuktikan React atau Tailwind dimuat melalui entry. |
| `npm run preview` | Meninjau hasil build setelah `npm run build` dijalankan. Hasilnya mengikuti isi build, yang saat ini belum berisi aplikasi. |

Belum ada script lint, tes fitur, atau `typecheck`. Gunakan npm saja dan pertahankan `package-lock.json`; jangan menjalankan `create-vite` ulang atau membuat lockfile package manager lain.

## Hasil pemeriksaan setup

| Pemeriksaan yang dijalankan | Hasil |
| --- | --- |
| `npm ls --depth=0` | Lulus; enam dependency langsung terpasang, tanpa paket hilang atau berlebih setelah pembersihan paket lokal yang tidak terpakai. |
| Manifest dan lockfile | Lulus; nama, versi, dependency, batas engine, dan versi paket langsung konsisten. |
| `node --check vite.config.js` dan pemuatan konfigurasi Vite | Lulus; sintaks valid, plugin React/Tailwind termuat, root serta alamat/port tetap sesuai. |
| `npm run build -- --outDir /tmp/kdz-station-frontend-build-…` | Lulus; hasil hanya `index.html` berisi komentar. Pemeriksaan memakai folder sementara, tanpa mengubah entry aplikasi. |
| Pemrosesan `src/styles/index.css` dengan Vite, entry CSS, dan `write: false` | Lulus; import diproses menjadi CSS Tailwind 4.3.5 di memori. Ini memeriksa setup stylesheet secara terpisah, bukan integrasi dengan React. |
| Struktur dan batas isi sumber | Seluruh 32 file yang diminta tersedia. File aplikasi tetap komentar; hanya stylesheet aktivasi Tailwind yang berisi directive. `.gitkeep` hanya ada pada dua folder aset kosong. |
| `git diff --check` dan tautan lokal dokumentasi | Lulus; tidak ditemukan masalah whitespace atau target file lokal yang hilang. |

Server dev/preview, browser, autentikasi, integrasi API, dan tes fitur belum dijalankan. Build HTML kerangka dan pemeriksaan CSS tidak membuktikan aplikasi bekerja. Backend serta file SQL tidak diubah oleh setup frontend ini.

Konteks proyek dan batas kerja tersedia pada [AGENTS.md](../AGENTS.md), serta hubungan frontend/backend pada [panduan pembagian pekerjaan](../docs/pembagian-kerja.md).
