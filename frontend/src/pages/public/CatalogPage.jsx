import { useEffect, useRef, useState } from "react";
import PublicLayout from "../../layouts/PublicLayout.jsx";
import ProductCard from "../../components/catalog/ProductCard.jsx";
import { ambilDaftarProduk } from "../../services/catalogService.js";

const samaKategori = (a, b) =>
  a.localeCompare(b, "id", { sensitivity: "base" }) === 0;

// "" berarti tanpa filter; null berarti masukan tidak valid (tidak dikirim ke API).
function umurValid(teks) {
  if (teks.trim() === "") return "";
  const n = Number(teks);
  return Number.isInteger(n) && n >= 0 && n <= 120 ? String(n) : null;
}

export default function CatalogPage({ params }) {
  const [query, setQuery] = useState(params.get("q") || "");
  const [category, setCategory] = useState(params.get("kategori") || "");
  const [age, setAge] = useState("");
  const [umurDipakai, setUmurDipakai] = useState("");
  const [sort, setSort] = useState("");
  const [muat, setMuat] = useState({ status: "loading", data: [], error: "" });
  const [ulang, setUlang] = useState(0);
  const dialog = useRef(null);
  const searchRef = useRef(null);
  useEffect(() => {
    if (params.has("cari")) searchRef.current?.focus();
  }, [params]);

  // Tunggu sebentar setelah pengguna berhenti mengetik agar tidak memanggil API per tombol.
  const umurMasukan = umurValid(age);
  useEffect(() => {
    if (umurMasukan === null) return;
    const timer = setTimeout(() => setUmurDipakai(umurMasukan), 400);
    return () => clearTimeout(timer);
  }, [umurMasukan]);

  useEffect(() => {
    const controller = new AbortController();
    setMuat((m) => ({ ...m, status: "loading", error: "" }));
    ambilDaftarProduk(umurDipakai, { signal: controller.signal })
      .then((data) => setMuat({ status: "ready", data, error: "" }))
      .catch((error) => {
        if (error.name === "AbortError") return;
        setMuat({ status: "error", data: [], error: error.message });
      });
    return () => controller.abort();
  }, [umurDipakai, ulang]);

  const categories = [...new Set(muat.data.map((p) => p.nama_kategori))].sort(
    (a, b) => a.localeCompare(b, "id"),
  );
  const search = query.trim().toLocaleLowerCase("id-ID");
  const filtered = muat.data.filter(
    (p) =>
      `${p.nama_produk} ${p.merek} ${p.nama_kategori} ${p.sku}`
        .toLocaleLowerCase("id-ID")
        .includes(search) &&
      (!category || samaKategori(p.nama_kategori, category)),
  );
  const results =
    sort === "price"
      ? filtered.toSorted((a, b) => Number(a.harga_jual) - Number(b.harga_jual))
      : sort === "name"
        ? filtered.toSorted((a, b) =>
            a.nama_produk.localeCompare(b.nama_produk, "id"),
          )
        : filtered;

  const reset = () => {
    setQuery("");
    setCategory("");
    setAge("");
    setUmurDipakai("");
    setSort("");
  };
  const filters = (scope) => (
    <>
      <h2>Saring mainan</h2>
      <label>
        Usia pengguna
        <input
          type="number"
          min="0"
          max="120"
          step="1"
          placeholder="Masukkan usia"
          value={age}
          aria-invalid={umurMasukan === null}
          onChange={(e) => setAge(e.target.value)}
        />
      </label>
      {umurMasukan === null && (
        <p className="small field-error" role="alert">
          Isi usia dengan bilangan bulat 0–120.
        </p>
      )}
      <fieldset>
        <legend>Kategori</legend>
        {categories.length === 0 && (
          <p className="small muted">Kategori tampil setelah produk dimuat.</p>
        )}
        {categories.map((name) => (
          <label className="category-option" key={name}>
            <input
              type="radio"
              name={`${scope}-category`}
              value={name}
              checked={!!category && samaKategori(category, name)}
              onChange={() => setCategory(name)}
            />
            {name}
          </label>
        ))}
      </fieldset>
      <button className="text-button" onClick={reset}>
        Hapus filter
      </button>
      <p className="small muted">
        Filter usia menampilkan mainan yang rentang usianya memuat usia
        tersebut.
      </p>
    </>
  );

  let content;
  if (muat.status === "loading") {
    content = (
      <div className="empty-state" role="status">
        Memuat produk…
      </div>
    );
  } else if (muat.status === "error") {
    content = (
      <div className="empty-state" role="alert">
        <h2>Katalog gagal dimuat</h2>
        <p>{muat.error}</p>
        <button className="button" onClick={() => setUlang((n) => n + 1)}>
          Coba lagi
        </button>
      </div>
    );
  } else if (muat.data.length === 0) {
    content = (
      <div className="empty-state">
        <h2>
          {umurDipakai === ""
            ? "Belum ada mainan yang dijual"
            : `Belum ada mainan untuk usia ${umurDipakai} tahun`}
        </h2>
        {umurDipakai !== "" && (
          <button className="button" onClick={reset}>
            Hapus filter usia
          </button>
        )}
      </div>
    );
  } else if (results.length === 0) {
    content = (
      <div className="empty-state">
        <h2>Mainan belum ditemukan</h2>
        <p>Coba kata kunci atau filter lain.</p>
        <button className="button" onClick={reset}>
          Hapus pencarian dan filter
        </button>
      </div>
    );
  } else {
    content = (
      <div className="product-grid catalog-products">
        {results.map((product) => (
          <ProductCard product={product} key={product.id_produk} />
        ))}
      </div>
    );
  }

  return (
    <PublicLayout>
      <div className="content-width catalog-page" data-figma-node="143:2531">
        <h1>Jelajahi mainan</h1>
        <p className="data-notice">
          Harga dan stok diambil dari data toko saat halaman dimuat. Pembelian
          langsung di toko.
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
                {muat.status === "ready" ? `${results.length} produk` : ""}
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
            {content}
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
