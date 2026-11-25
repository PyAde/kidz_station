import { useEffect, useState } from "react";
import PublicLayout from "../../layouts/PublicLayout.jsx";
import ProductGallery from "../../components/catalog/ProductGallery.jsx";
import StoreStockPicker, {
  IconPin,
} from "../../components/catalog/StoreStockPicker.jsx";
import { ambilDetailProduk } from "../../services/catalogService.js";
import {
  formatRupiah,
  labelStok,
  labelUsia,
} from "../../components/catalog/catalogFormat.js";

const NOT_FOUND = { status: "notfound", product: null, error: "" };

export default function ProductDetailPage({ id }) {
  // id berasal dari alamat #/produk/<id>; selain bilangan bulat positif pasti tidak ada.
  const validId = /^[1-9]\d*$/.test(id);
  const [muat, setMuat] = useState(
    validId ? { status: "loading", product: null, error: "" } : NOT_FOUND,
  );
  const [ulang, setUlang] = useState(0);
  // Pilihan toko dicatat bersama id produknya, supaya tidak terbawa saat
  // pengunjung pindah ke produk lain (komponen ini tidak dibuat ulang).
  const [pilihan, setPilihan] = useState({ produk: null, lokasi: null });

  useEffect(() => {
    if (!validId) return;
    const controller = new AbortController();
    setMuat({ status: "loading", product: null, error: "" });
    ambilDetailProduk(id, { signal: controller.signal })
      .then((product) => setMuat({ status: "ready", product, error: "" }))
      .catch((error) => {
        if (error.name === "AbortError") return;
        setMuat(
          error.status === 404
            ? NOT_FOUND
            : { status: "error", product: null, error: error.message },
        );
      });
    return () => controller.abort();
  }, [id, validId, ulang]);

  if (muat.status === "loading")
    return (
      <PublicLayout>
        <div className="content-width empty-state" role="status">
          Memuat detail produk…
        </div>
      </PublicLayout>
    );
  if (muat.status === "error")
    return (
      <PublicLayout>
        <div className="content-width empty-state" role="alert">
          <h1>Detail produk gagal dimuat</h1>
          <p>{muat.error}</p>
          <button className="button" onClick={() => setUlang((n) => n + 1)}>
            Coba lagi
          </button>
          <a href="#/katalog">Kembali ke katalog</a>
        </div>
      </PublicLayout>
    );
  if (muat.status === "notfound")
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

  const product = muat.product;
  const daftarToko = product.stok_per_toko;
  const tokoAda = daftarToko.filter((t) => t.stok_tersedia > 0);
  const semuaHabis = daftarToko.length > 0 && tokoAda.length === 0;
  // Bawaan: toko dengan stok tersedia terbanyak (jika sama, urutan API yang
  // pertama). Jika semua 0, hasilnya toko pertama.
  const tokoTerbanyak = daftarToko.reduce(
    (terbaik, t) => (t.stok_tersedia > terbaik.stok_tersedia ? t : terbaik),
    daftarToko[0],
  );
  const toko =
    (pilihan.produk === id &&
      daftarToko.find((t) => t.id_lokasi === pilihan.lokasi)) ||
    tokoTerbanyak;
  return (
    <PublicLayout>
      <div className="content-width product-detail">
        <a href="#/katalog">← Kembali ke katalog</a>
        <div className="detail-grid">
          <ProductGallery product={product} key={product.sku} />
          <section className="detail-copy">
            <p className="eyebrow">
              {product.merek} · {product.nama_kategori.toUpperCase()}
            </p>
            <h1>{product.nama_produk}</h1>
            <p className="muted">
              SKU {product.sku} · Sasaran: {product.jenis_kelamin_sasaran}
            </p>
            <p className="price">{formatRupiah(product.harga_jual)}</p>
            <span className="age-badge">
              Usia {labelUsia(product.rentang_usia)}
            </span>
            <p className="stock-highlight">
              {product.stok_tersedia > 0
                ? `${product.stok_tersedia} tersedia di ${tokoAda.length} toko`
                : semuaHabis
                  ? "Stok habis di semua toko"
                  : "Stok habis di toko"}
            </p>
            <p className="muted">Pembelian langsung di toko.</p>
            <section className="stock-panel" aria-labelledby="stock-title">
              <h2 id="stock-title">Cek stok per toko</h2>
              {semuaHabis && (
                <p className="stock-panel-note">Stok habis di semua toko</p>
              )}
              {toko ? (
                <>
                  <StoreStockPicker
                    stores={product.stok_per_toko}
                    value={toko.id_lokasi}
                    onChange={(lokasi) => setPilihan({ produk: id, lokasi })}
                    labelId="stock-title"
                  />
                  <div className="stock-store-detail" aria-live="polite">
                    <span>{toko.alamat_lokasi}</span>
                    {toko.no_telepon && (
                      <a
                        href={`tel:${toko.no_telepon.replace(/[^\d+]/g, "")}`}
                      >
                        Telp. {toko.no_telepon}
                      </a>
                    )}
                  </div>
                  {/* Satu tautan internal ke halaman peta; Google Maps dibuka dari sana. */}
                  <a
                    className="stock-location-link"
                    href={`#/lokasi?${new URLSearchParams({ toko: toko.kode_lokasi, dari: id })}`}
                  >
                    <IconPin />
                    <span>Lihat lokasi toko</span>
                    <span className="stock-location-arrow" aria-hidden="true">
                      →
                    </span>
                  </a>
                </>
              ) : (
                <p>Belum ada toko aktif.</p>
              )}
            </section>
          </section>
        </div>
      </div>
    </PublicLayout>
  );
}
