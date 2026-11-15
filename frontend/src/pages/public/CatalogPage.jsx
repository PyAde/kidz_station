import { useEffect, useRef, useState } from "react";
import PublicLayout from "../../layouts/PublicLayout.jsx";
import ProductCard from "../../components/catalog/ProductCard.jsx";
import { filterProducts, stores } from "../../data/designExamples.js";

export default function CatalogPage({ params }) {
  const [query, setQuery] = useState(params.get("q") || "");
  const [store, setStore] = useState(params.get("toko") || "");
  const [category, setCategory] = useState(params.get("kategori") || "");
  const [age, setAge] = useState("");
  const [sort, setSort] = useState("");
  const dialog = useRef(null);
  const searchRef = useRef(null);
  useEffect(() => {
    if (params.has("cari")) searchRef.current?.focus();
  }, [params]);
  const results = filterProducts({ query, store, category, age, sort });
  const reset = () => {
    setQuery("");
    setStore("");
    setCategory("");
    setAge("");
    setSort("");
  };
  const filters = (scope) => (
    <>
      <h2>Saring mainan</h2>
      <label>
        Lokasi
        <select
          aria-label="Lokasi"
          value={store}
          onChange={(e) => setStore(e.target.value)}
        >
          <option value="">Semua toko</option>
          {stores.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>
      </label>
      <label>
        Usia pengguna
        <input
          type="number"
          min="0"
          max="120"
          placeholder="Masukkan usia"
          value={age}
          onChange={(e) => setAge(e.target.value)}
        />
      </label>
      <fieldset>
        <legend>Kategori</legend>
        {["Model kit", "Konstruksi", "Boneka", "Kendaraan", "Mainan aksi"].map(
          (name) => (
            <label className="category-option" key={name}>
              <input
                type="radio"
                name={`${scope}-category`}
                value={name}
                checked={category === name}
                onChange={() => setCategory(name)}
              />
              {name}
            </label>
          ),
        )}
      </fieldset>
      <button className="text-button" onClick={reset}>
        Hapus filter
      </button>
      <p className="small muted">
        Usia mengikuti label pada contoh desain. Data usia yang belum tersedia
        tidak dimasukkan ke hasil filter usia.
      </p>
    </>
  );
  return (
    <PublicLayout>
      <div className="content-width catalog-page" data-figma-node="143:2531">
        <h1>Jelajahi mainan</h1>
        <p className="data-notice">
          Data contoh Figma · Harga dan stok belum terhubung ke API.
        </p>
        <div className="catalog-layout">
          <aside className="catalog-filters">{filters("sidebar")}</aside>
          <section className="catalog-results" aria-labelledby="results-title">
            <div className="catalog-toolbar">
              <h2 id="results-title">Temukan pilihanmu</h2>
              <button
                className="button button-outline mobile-filter"
                onClick={() => dialog.current.showModal()}
              >
                Filter
              </button>
              <p className="result-count" role="status">
                {results.length} produk
              </p>
              <label className="sort-label">
                <span className="sr-only">Urutkan produk</span>
                <select value={sort} onChange={(e) => setSort(e.target.value)}>
                  <option value="">Urutkan harga</option>
                  <option value="price">Harga terendah</option>
                  <option value="name">Nama produk</option>
                </select>
              </label>
            </div>
            <label className="catalog-search">
              <span className="sr-only">Cari di katalog</span>
              <input
                ref={searchRef}
                placeholder="Cari nama mainan atau merek"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </label>
            {results.length ? (
              <div className="product-grid catalog-products">
                {results.map((product) => (
                  <ProductCard
                    product={product}
                    store={store}
                    key={product.id}
                  />
                ))}
              </div>
            ) : (
              <div className="empty-state">
                <h2>Mainan belum ditemukan</h2>
                <p>Coba kata kunci atau filter lain.</p>
                <button className="button" onClick={reset}>
                  Hapus pencarian dan filter
                </button>
              </div>
            )}
          </section>
        </div>
        <dialog className="filter-dialog" ref={dialog}>
          <form method="dialog">
            <button className="button button-outline" autoFocus>
              Tutup filter
            </button>
          </form>
          <div className="dialog-filters">{filters("dialog")}</div>
          <button className="button" onClick={() => dialog.current.close()}>
            Lihat {results.length} produk
          </button>
        </dialog>
      </div>
    </PublicLayout>
  );
}
