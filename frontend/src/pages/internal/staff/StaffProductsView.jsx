import { useState } from "react";

// ID ini hanya untuk pratinjau. Saat integrasi, ambil pilihan dari API rentang usia.
const ages = [
  [1, "3 tahun ke atas"],
  [2, "4 tahun ke atas"],
  [3, "8 tahun ke atas"],
  [4, "15 tahun ke atas"],
];

const fields = [
  ["sku", "SKU", 50],
  ["nama_produk", "Nama produk", 150],
  ["nama_kategori", "Kategori", 100],
  ["merek", "Merek", 100],
];

const emptyProduct = {
  sku: "",
  nama_produk: "",
  nama_kategori: "",
  merek: "",
  harga_jual: "",
  jenis_kelamin_sasaran: "Semua",
  id_rentang_usia: "",
  status_produk: "Dijual",
};

export function initialProducts(racks) {
  const bySku = new Map();

  for (const rack of racks) {
    if (!bySku.has(rack.sku)) {
      bySku.set(rack.sku, {
        ...emptyProduct,
        id: rack.sku,
        sku: rack.sku,
        nama_produk: rack.productName,
      });
    }
  }

  return Array.from(bySku.values());
}

export default function StaffProductsView({ products, onSave }) {
  const [draft, setDraft] = useState(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [query, setQuery] = useState("");

  function open(product) {
    setError("");
    setNotice("");
    setDraft({ ...product });
  }

  function change(event) {
    const { name, value } = event.target;
    setDraft((prev) => ({ ...prev, [name]: value }));
    setError("");
  }

  function submit(event) {
    event.preventDefault();

    const product = { ...draft };

    for (const [key, label] of fields) {
      product[key] = product[key].trim();

      if (!product[key]) {
        setError(`${label} wajib diisi.`);
        return;
      }
    }

    const skuUsed = products.some(
      (other) =>
        other.id !== draft.id &&
        other.sku.toLowerCase() === product.sku.toLowerCase(),
    );

    if (skuUsed) {
      setError("SKU sudah digunakan produk lain.");
      return;
    }

    product.id = draft.id ?? crypto.randomUUID();
    product.harga_jual = Number(product.harga_jual);
    product.id_rentang_usia = Number(product.id_rentang_usia);

    onSave(product);
    setDraft(null);
    setQuery("");
    setNotice(`${product.nama_produk} tersimpan pada simulasi.`);
  }

  if (draft) {
    return (
      <section className="owner-section">
        <h1>{draft.id ? "Ubah produk" : "Tambah produk"}</h1>

        <form className="owner-card" onSubmit={submit}>
          <div className="owner-form-grid">
            {fields.map(([key, label, limit]) => (
              <label key={key} className="owner-field">
                {label}
                <input
                  name={key}
                  value={draft[key]}
                  onChange={change}
                  maxLength={limit}
                  required
                />
              </label>
            ))}

            <label className="owner-field">
              Harga jual (Rp)
              <input
                name="harga_jual"
                type="number"
                min="0"
                max="9999999999.99"
                step="0.01"
                value={draft.harga_jual}
                onChange={change}
                required
              />
            </label>

            <label className="owner-field">
              Rentang usia
              <select
                name="id_rentang_usia"
                value={draft.id_rentang_usia}
                onChange={change}
                required
              >
                <option value="">Pilih rentang usia</option>
                {ages.map(([id, label]) => (
                  <option key={id} value={id}>
                    {label}
                  </option>
                ))}
              </select>
            </label>

            <label className="owner-field">
              Target produk
              <select
                name="jenis_kelamin_sasaran"
                value={draft.jenis_kelamin_sasaran}
                onChange={change}
              >
                {["Semua", "Anak laki-laki", "Anak perempuan"].map((target) => (
                  <option key={target}>{target}</option>
                ))}
              </select>
            </label>

            <label className="owner-field">
              Status produk
              <select
                name="status_produk"
                value={draft.status_produk}
                onChange={change}
              >
                <option>Dijual</option>
                <option>Tidak Dijual</option>
              </select>
            </label>
          </div>

          {error && <p role="alert">{error}</p>}

          <div className="owner-actions-row">
            <button className="button" type="submit">
              Simpan produk
            </button>
            <button
              className="button button-outline"
              type="button"
              onClick={() => setDraft(null)}
            >
              Batal
            </button>
          </div>
        </form>
      </section>
    );
  }

  const keyword = query.trim().toLowerCase();
  const rows = products.filter((product) =>
    `${product.sku} ${product.nama_produk}`.toLowerCase().includes(keyword),
  );

  function editButton(product) {
    return (
      <button
        className="button button-outline"
        type="button"
        aria-label={`Ubah ${product.nama_produk}`}
        onClick={() => open(product)}
      >
        Ubah
      </button>
    );
  }

  return (
    <section className="owner-section">
      <h1>Produk</h1>

      <div className="owner-toolbar">
        <label className="owner-field">
          Cari nama atau SKU
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </label>
        <button
          className="button"
          type="button"
          onClick={() => open(emptyProduct)}
        >
          Tambah produk
        </button>
      </div>

      {notice && <p role="status">{notice}</p>}
      {rows.length === 0 && <p>Produk tidak ditemukan.</p>}

      <div className="dashboard-table">
        <table>
          <thead>
            <tr>
              <th>SKU</th>
              <th>Produk</th>
              <th>Status</th>
              <th>Aksi</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((product) => (
              <tr key={product.id}>
                <td>{product.sku}</td>
                <td>{product.nama_produk}</td>
                <td>{product.status_produk}</td>
                <td>{editButton(product)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="dashboard-mobile-cards">
        {rows.map((product) => (
          <article key={product.id}>
            <h3>{product.nama_produk}</h3>
            <p>
              {product.sku} · {product.status_produk}
            </p>
            {editButton(product)}
          </article>
        ))}
      </div>
    </section>
  );
}
