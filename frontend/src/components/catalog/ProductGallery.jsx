import { useState } from "react";
import ProductImage from "./ProductImage.jsx";
import { daftarFotoProduk } from "../../data/fotoProduk.js";

// Foto utama detail produk + thumbnail. Thumbnail hanya tampil jika
// produk punya dua foto atau lebih. Tombol asli, jadi Tab, Enter, dan
// Space sudah bekerja tanpa penanganan keyboard tambahan.
// Pasang dengan key={product.sku} agar pilihan kembali ke foto pertama saat produk berganti.
export default function ProductGallery({ product }) {
  const daftar = daftarFotoProduk(product.sku);
  const [aktif, setAktif] = useState(0);
  const total = daftar.length;
  const altFoto = (i) =>
    total > 1
      ? `${product.nama_produk}, foto ${i + 1} dari ${total}`
      : product.nama_produk;

  return (
    <div className="detail-gallery">
      <div className="detail-photo">
        <ProductImage
          product={product}
          src={daftar[aktif]}
          alt={altFoto(aktif)}
          eager
        />
      </div>
      {total > 1 && (
        <div
          className="gallery-controls"
          role="group"
          aria-label={`Foto ${product.nama_produk}`}
        >
          {daftar.map((src, i) => (
            <button
              type="button"
              key={src}
              aria-pressed={i === aktif}
              onClick={() => setAktif(i)}
            >
              <ProductImage
                product={product}
                src={src}
                alt={`Tampilkan foto ${i + 1} dari ${total}`}
                compact
              />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
