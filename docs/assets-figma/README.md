# Aset Figma Kidz Station

Paket ini berisi **31 aset** yang diambil dari desain [Kids Station](https://www.figma.com/design/C8iHjVcNehTlfPjPugqAW9/Kids_Station). Warna, gambar, latar, dan batas potong pada ekspor Figma dipertahankan. Tidak ada aset yang digambar ulang atau dibuat ulang dengan AI untuk paket ini.

## Cara memasukkan ke repository

1. Ekstrak ZIP ke folder sementara.
2. Buka folder `kidz_station_assets_figma` hasil ekstraksi.
3. Salin folder `frontend` dan `docs` di dalamnya ke root repository `kdz_station` dengan cara **menggabungkan folder**.
4. Paket hanya menambahkan berkas aset dan dokumentasi pada `docs/assets-figma/`. Paket tidak membawa `package.json`, kode halaman, SQL, atau README utama proyek.
5. Buka `docs/assets-figma/preview.html` di browser untuk melihat galeri seluruh aset.

Jika pengelola berkas menanyakan penggantian berkas yang sudah ada dengan nama sama, bandingkan terlebih dahulu. Selesaikan rebase Git yang masih berlangsung sebelum membuat commit baru untuk penambahan aset ini.

## Memilih berkas

- `images/hero/ilustrasi-komik.png`: komposisi lengkap tiga panel RX-78, Megazord, dan Nissan R34 yang digunakan pada beranda publik.
- `images/hero/rx78.png` dan `megazord.png`: berkas gambar sumber asli yang sudah transparan dalam Figma, disalin tanpa konversi atau kompresi ulang.
- `images/hero/nissan-r34.png`: ekspor PNG objek Nissan dari Figma pada ukuran node, bukan salinan gambar sumber pada resolusi unggahan penuh.
- `images/hero/panel-*.png`: panel sesuai instance beranda, termasuk bentuk tepi pada desain.
- `images/hero/*-crop-desain.png`: karakter dengan recrop yang sudah diterapkan di desain.
- `images/products/*-card.png`: hasil ekspor area foto kartu, tanpa judul, harga, atau angka stok.
- `images/products/originals/*.jpg`: JPEG produk asli sebelum recrop kartu, disalin tanpa kompresi ulang. Gambar sumber Gundam sama dengan `images/hero/rx78.png`.
- `branding/*.svg`: logo tulisan putih dari dua komponen yang ada di Figma. Pratinjaunya memakai latar gelap agar terlihat. SVG merupakan ekspor tulisan desain, bukan berkas logo korporat baru.
- `icons/*.svg`: ikon hasil ekspor dari koleksi desain.
- `extras/`: aset tambahan yang masih berada pada koleksi desain. Keberadaan `cart.svg` tidak mengubah ruang lingkup website publik: tetap katalog tanpa keranjang dan checkout.

## Peta dan aset bergaya 3D

`images/maps/bali-preview.png` adalah gambar pratinjau yang sudah dipasang pada frame lokasi Bali di Figma. Nama area dan penanda toko yang tampak di dalam gambar merupakan bagian dari gambar sumber tersebut. Paket ini tidak menghapusnya atau memisahkannya secara artifisial.

Gambar bergaya 3D dalam paket ini adalah PNG. **Paket ini tidak berisi model `.glb`/`.gltf`, mesh, atau aplikasi peta interaktif.** Perilaku putar objek dan interaksi peta perlu diimplementasikan terpisah dari aset gambar. Data lokasi toko pada desain masih berupa contoh.

Pada implementasi peta, pertahankan atribusi sumber data dan penyedia peta yang digunakan. Teks sumber pada desain menyebut OpenStreetMap. Gambar dan merek pada berkas ini mengikuti sumber desain masing-masing; paket ini tidak memberikan lisensi baru atas aset tersebut.

## Format dan integritas

- `original-image` pada manifest berarti byte gambar sumber diambil langsung dari Figma.
- `node-export` berarti objek diekspor menjadi PNG atau SVG menggunakan tampilan dan ukuran node Figma. Efek, recrop, ruang transparan, atau bentuk panel yang sudah ada di desain dipertahankan oleh ekspor.
- Tidak dilakukan konversi ke WebP, pengubahan warna, penghapusan latar tambahan, atau pembesaran gambar dalam paket ini.
- Font yang tercatat pada komponen logo header adalah Nunito Black. Berkas font tidak disertakan; tulisan logo sudah diekspor sebagai SVG.
- `manifest.json` dan `daftar-aset.csv` mencatat asal node, ukuran berkas, dimensi hasil ekspor, dan SHA-256 setiap aset.

## Daftar aset

Jalur berikut dihitung dari `frontend/src/assets/`.

| Berkas | Dimensi | Keterangan |
| --- | --- | --- |
| `images/hero/rx78.png` | 675 × 900 | RX-78 — gambar asli transparan |
| `images/hero/megazord.png` | 675 × 900 | Megazord — gambar asli transparan |
| `images/hero/nissan-r34.png` | 620 × 320 | Nissan R34 — ekspor objek Figma |
| `images/hero/ilustrasi-komik.png` | 568 × 515 | Komposisi tiga panel yang dipakai di beranda |
| `images/hero/panel-kuning.png` | 301 × 312 | Panel kuning sesuai instance beranda |
| `images/hero/panel-hijau.png` | 320 × 339 | Panel hijau sesuai instance beranda |
| `images/hero/panel-merah.png` | 568 × 157 | Panel lintasan merah sesuai instance beranda |
| `images/hero/rx78-crop-desain.png` | 291 × 332 | RX-78 dengan batas potong pada beranda |
| `images/hero/megazord-crop-desain.png` | 290 × 353 | Megazord dengan batas potong pada beranda |
| `images/products/gundam-card.png` | 304 × 222 | Foto Gundam sesuai recrop kartu katalog |
| `images/products/lego-card.png` | 304 × 222 | Foto LEGO sesuai recrop kartu katalog |
| `images/products/pooh-card.png` | 304 × 222 | Foto Pooh sesuai recrop kartu katalog |
| `images/products/nerf-card.png` | 304 × 222 | Foto NERF sesuai recrop kartu katalog |
| `images/products/gundam-aerial-card.png` | 304 × 222 | Foto Gundam Aerial sesuai recrop kartu katalog |
| `images/products/mobil-miniatur-card.png` | 250 × 240 | Mobil miniatur pada komponen katalog |
| `images/products/originals/lego.jpg` | 500 × 500 | JPEG asli LEGO sebelum recrop kartu |
| `images/products/originals/pooh.jpg` | 500 × 500 | JPEG asli Pooh sebelum recrop kartu |
| `images/products/originals/nerf.jpg` | 500 × 500 | JPEG asli NERF sebelum recrop kartu |
| `images/products/originals/gundam-aerial.jpg` | 454 × 600 | JPEG asli Gundam Aerial sebelum recrop kartu |
| `images/maps/bali-preview.png` | 868 × 460 | Pratinjau geografis Bali yang dipakai dalam desain |
| `branding/logo-kidz-station-putih.svg` | 221 × 30 | Logo tulisan putih dari navigasi publik |
| `branding/logo-navbar-asli.svg` | 212 × 28 | Logo tulisan putih dari komponen header |
| `icons/search.svg` | 48 × 48 | Pencarian |
| `icons/pin.svg` | 48 × 48 | Lokasi |
| `icons/menu.svg` | 48 × 48 | Menu |
| `icons/user.svg` | 48 × 48 | Pengguna |
| `icons/eye.svg` | 32 × 32 | Lihat atau sembunyikan kata sandi |
| `extras/icons/cart.svg` | 48 × 48 | Ikon keranjang yang masih tersimpan di koleksi desain |
| `extras/images/rover.png` | 550 × 413 | Rover dari koleksi aset terpisah |
| `extras/images/mobil-terpisah.png` | 550 × 344 | Mobil dari koleksi aset terpisah |
| `extras/images/latar-foto.png` | 1487 × 955 | Foto latar kayu, dinding, dan poster |
