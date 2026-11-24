import { useState } from "react";
import { fotoProduk, ikonKategori } from "../../data/fotoProduk.js";

// Gambar produk dari aset desain (lewat SKU). Jika produk belum punya foto,
// atau file gagal dimuat, tampil placeholder berikon kategori, bukan ikon rusak.
// src dan alt opsional: dipakai galeri detail produk untuk foto selain yang pertama.
export default function ProductImage({
  product,
  src,
  alt = product.nama_produk,
  eager = false,
  compact = false,
}) {
  const foto = src ?? fotoProduk(product.sku);
  // Simpan src yang gagal, supaya pergantian foto di galeri tetap dicoba.
  const [gagal, setGagal] = useState(null);

  if (foto && gagal !== foto)
    return (
      <img
        src={foto}
        alt={alt}
        loading={eager ? "eager" : "lazy"}
        decoding="async"
        onError={() => setGagal(foto)}
      />
    );

  const pesan = foto ? "Foto tidak dapat dimuat" : "Foto segera hadir";
  return (
    <span
      className={`photo-placeholder ${compact ? "photo-placeholder-compact" : ""}`}
      role="img"
      aria-label={`${alt}: ${pesan.toLowerCase()}`}
    >
      <span
        className="photo-placeholder-icon"
        aria-hidden="true"
        style={{ maskImage: `url("${ikonKategori(product.nama_kategori)}")` }}
      />
      {!compact && <span aria-hidden="true">{pesan}</span>}
    </span>
  );
}
