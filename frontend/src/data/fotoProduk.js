// Foto produk dari aset Kidz Station, dipasangkan lewat SKU.
// Database belum mempunyai kolom foto produk; ini bukan data dari API.
//
// Cara menambah foto:
// 1. Simpan file di src/assets/images/products/ dengan nama
//    <sku-huruf-kecil>-<urutan>.<png|jpg|webp>, misalnya pz-001-1.jpg, pz-001-2.jpg.
// 2. Import file itu di bawah, lalu tambahkan ke daftar SKU-nya di FOTO_PER_SKU.
//    Foto pertama dipakai di kartu katalog dan sebagai foto utama detail produk.
//    Galeri thumbnail muncul otomatis jika satu SKU punya dua foto atau lebih.
// Pakai SKU, bukan id_produk: id bisa berubah saat data dimuat ulang.
import rx78 from "../assets/images/hero/rx78.png";
import rx78Dekat from "../assets/images/hero/rx78-crop-desain.png";
import megazord from "../assets/images/hero/megazord.png";
import megazordDekat from "../assets/images/hero/megazord-crop-desain.png";
import skyline from "../assets/extras/images/mobil-terpisah.png";
import puzzleIcon from "../assets/interactive/puzzle-piece.svg";
import robotIcon from "../assets/interactive/robot.svg";
import rocketIcon from "../assets/interactive/rocket-launch.svg";

const FOTO_PER_SKU = {
  "GP-078": [rx78, rx78Dekat], // Gunpla RX-78-2 High Grade
  "AF-021": [megazord, megazordDekat], // Figur Megazord Deluxe
  "DC-034": [skyline], // Diecast Nissan Skyline R34 1:64
};

// Ikon cadangan per kategori untuk produk yang belum punya gambar.
const IKON_PER_KATEGORI = {
  puzzle: puzzleIcon,
  "action figure": robotIcon,
  "model kit": robotIcon,
};

// Semua foto satu produk, urut sesuai daftar; [] jika belum ada.
export const daftarFotoProduk = (sku) => FOTO_PER_SKU[sku] ?? [];

// Foto utama (pertama) atau null.
export const fotoProduk = (sku) => daftarFotoProduk(sku)[0] ?? null;

export const ikonKategori = (kategori) =>
  IKON_PER_KATEGORI[kategori.toLocaleLowerCase("id-ID")] ?? rocketIcon;
