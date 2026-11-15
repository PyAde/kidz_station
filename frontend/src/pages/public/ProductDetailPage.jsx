import { useState } from "react";
import PublicLayout from "../../layouts/PublicLayout.jsx";
import AssetImage from "../../components/common/AssetImage.jsx";
import {
  money,
  products,
  stockLabel,
  stores,
} from "../../data/designExamples.js";

export default function ProductDetailPage({ id }) {
  const product = products.find((p) => p.id === id);
  const [zoom, setZoom] = useState(false);
  if (!product)
    return (
      <PublicLayout>
        <div className="content-width empty-state">
          <h1>Produk tidak ditemukan</h1>
          <a className="button" href="#/katalog">
            Kembali ke katalog
          </a>
        </div>
      </PublicLayout>
    );
  return (
    <PublicLayout>
      <div
        className="content-width product-detail"
        data-figma-node={product.node}
      >
        <a href="#/katalog">← Kembali ke katalog</a>
        <div className="detail-grid">
          <div className="detail-gallery">
            <div className={`detail-photo ${zoom ? "detail-photo-zoom" : ""}`}>
              <AssetImage src={product.image} alt={product.name} eager />
            </div>
            <div className="gallery-controls">
              <button
                aria-pressed={!zoom}
                aria-label="Lihat gambar utuh"
                onClick={() => setZoom(false)}
              >
                <AssetImage src={product.image} alt="Gambar utuh" />
              </button>
              <button
                aria-pressed={zoom}
                aria-label="Perbesar gambar produk"
                onClick={() => setZoom(true)}
              >
                <AssetImage src={product.image} alt="Perbesar" />
              </button>
            </div>
          </div>
          <section className="detail-copy">
            <p className="eyebrow">
              {product.brand} · {product.category.toUpperCase()}
            </p>
            <h1>{product.name}</h1>
            <p>{product.subtitle}</p>
            <p className="price">{money(product.price)}</p>
            <span className="age-badge">
              {product.minAge == null
                ? "Cek usia pada kemasan"
                : `Usia ${product.minAge}+ tahun`}
            </span>
            <p className="muted detail-description">{product.description}</p>
            <p className="stock-highlight">
              {stockLabel(product.stock[product.featuredStore])} di{" "}
              {stores.find((s) => s.id === product.featuredStore).name}
            </p>
            <p className="muted">Pembelian langsung di toko.</p>
            <button
              className="button"
              onClick={() => {
                document.getElementById("stock-section").focus();
                document
                  .getElementById("stock-section")
                  .scrollIntoView({ block: "center" });
              }}
            >
              Cek stok per toko
            </button>
            <p className="data-notice">
              Data contoh dari Figma · Belum terhubung ke API.
            </p>
          </section>
        </div>
        <section
          className="availability"
          id="stock-section"
          tabIndex="-1"
          aria-labelledby="stock-title"
        >
          <h2 id="stock-title">Ketersediaan di toko</h2>
          {stores.map((store) => (
            <a href={`#/lokasi?toko=${store.id}`} key={store.id}>
              {store.name} · {stockLabel(product.stock[store.id])}
            </a>
          ))}
        </section>
      </div>
    </PublicLayout>
  );
}
