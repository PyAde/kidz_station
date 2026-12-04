import { useState } from "react";

const TARGET_OPTIONS = ["Semua", "Laki-laki", "Perempuan"];

const EMPTY_PRODUCT = {
  id_produk: null,
  sku: "",
  nama_produk: "",
  nama_kategori: "",
  merek: "",
  harga_jual: "",
  jenis_kelamin_sasaran: "Semua",
  id_rentang_usia: "",
  status_produk: "Dijual",
};

function formatRupiah(nilai) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(Number(nilai || 0));
}

function formatRentangUsia(rentang) {
  if (!rentang) return "—";
  if (rentang.usia_akhir === null || rentang.usia_akhir === undefined) {
    return `${rentang.usia_awal} tahun ke atas`;
  }
  return `${rentang.usia_awal}–${rentang.usia_akhir} tahun`;
}

export default function StaffProductsView({
  products,
  ageRanges,
  onSave,
  onDelete,
  loading,
}) {
  const [draft, setDraft] = useState(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [deleteError, setDeleteError] = useState("");
  const [deletingId, setDeletingId] = useState(null);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [saving, setSaving] = useState(false);

  async function handleDelete(product) {
    const setuju = window.confirm(
      `Hapus permanen produk ${product.nama_produk} (${product.sku})? Produk yang sudah memiliki stok atau transaksi tidak dapat dihapus; ubah statusnya menjadi "Tidak Dijual" saja.`,
    );
    if (!setuju) return;

    setDeletingId(product.id_produk);
    setDeleteError("");
    setNotice("");
    try {
      await onDelete(product.id_produk);
      setNotice(
        `Produk ${product.nama_produk} (${product.sku}) berhasil dihapus.`,
      );
    } catch (err) {
      setDeleteError(err.message || "Gagal menghapus produk.");
    } finally {
      setDeletingId(null);
    }
  }

  function openCreate() {
    setError("");
    setNotice("");
    setDeleteError("");
    setDraft({ ...EMPTY_PRODUCT });
  }

  function openEdit(product) {
    setError("");
    setNotice("");
    setDeleteError("");
    setDraft({
      id_produk: product.id_produk,
      sku: product.sku,
      nama_produk: product.nama_produk,
      nama_kategori: product.nama_kategori,
      merek: product.merek,
      harga_jual: String(Number(product.harga_jual)),
      jenis_kelamin_sasaran: product.jenis_kelamin_sasaran || "Semua",
      id_rentang_usia: String(product.rentang_usia?.id_rentang_usia ?? ""),
      status_produk: product.status_produk || "Dijual",
    });
  }

  function change(event) {
    const { name, value } = event.target;
    setDraft((prev) => ({ ...prev, [name]: value }));
    setError("");
  }

  async function submit(event) {
    event.preventDefault();
    if (saving) return;

    const isEdit = Boolean(draft.id_produk);
    const cleaned = {
      ...draft,
      sku: draft.sku.trim().toUpperCase(),
      nama_produk: draft.nama_produk.trim(),
      nama_kategori: draft.nama_kategori.trim(),
      merek: draft.merek.trim(),
    };

    if (
      (!isEdit && !cleaned.sku) ||
      !cleaned.nama_produk ||
      !cleaned.nama_kategori ||
      !cleaned.merek
    ) {
      setError("SKU, nama produk, kategori, dan merek wajib diisi.");
      return;
    }

    if (!isEdit && !/^[A-Z]{2,4}-\d{3}\$/.test(cleaned.sku)) {
      setError(
        "Format SKU harus 2–4 huruf kapital, tanda hubung, lalu 3 digit (contoh: GP-013).",
      );
      return;
    }

    const harga = Number(cleaned.harga_jual);
    if (cleaned.harga_jual === "" || Number.isNaN(harga) || harga < 0) {
      setError("Harga jual harus berupa angka 0 atau lebih.");
      return;
    }

    if (!cleaned.id_rentang_usia) {
      setError("Rentang usia wajib dipilih.");
      return;
    }

    setSaving(true);
    setError("");
    try {
      const saved = await onSave(cleaned);
      setDraft(null);
      setNotice(
        isEdit
          ? `Perubahan produk ${saved.nama_produk} (${saved.sku}) tersimpan ke database.`
          : `Produk baru ${saved.nama_produk} (${saved.sku}) berhasil ditambahkan.`,
      );
    } catch (err) {
      setError(err.message || "Gagal menyimpan produk.");
    } finally {
      setSaving(false);
    }
  }

  if (draft) {
    const isEdit = Boolean(draft.id_produk);

    return (
      <section className="owner-section">
        <div className="owner-header-block">
          <div className="workspace-accent" />
          <p className="eyebrow">KATALOG PRODUK</p>
          <h1>{isEdit ? "Ubah produk" : "Tambah produk"}</h1>
          <p className="muted">
            {isEdit
              ? "Perbarui informasi atau status penjualan produk."
              : "Tambahkan produk baru ke master katalog Kidz Station."}
          </p>
        </div>

        <form className="owner-card" onSubmit={submit}>
          <div className="owner-form-grid">
            <label className="owner-field">
              SKU
              <input
                name="sku"
                value={draft.sku}
                onChange={change}
                maxLength={50}
                placeholder="Contoh: GP-013"
                readOnly={isEdit}
                required
              />
              {isEdit && (
                <span className="small muted">
                  SKU tidak dapat diubah karena terikat dengan file gambar
                  produk.
                </span>
              )}
            </label>

            <label className="owner-field">
              Nama produk
              <input
                name="nama_produk"
                value={draft.nama_produk}
                onChange={change}
                maxLength={150}
                required
              />
            </label>

            <label className="owner-field">
              Kategori
              <input
                name="nama_kategori"
                value={draft.nama_kategori}
                onChange={change}
                maxLength={100}
                placeholder="Contoh: Model Kit"
                required
              />
            </label>

            <label className="owner-field">
              Merek
              <input
                name="merek"
                value={draft.merek}
                onChange={change}
                maxLength={100}
                placeholder="Contoh: Bandai"
                required
              />
            </label>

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
                {ageRanges.map((rentang) => (
                  <option
                    key={rentang.id_rentang_usia}
                    value={rentang.id_rentang_usia}
                  >
                    {formatRentangUsia(rentang)}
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
                {TARGET_OPTIONS.map((target) => (
                  <option key={target} value={target}>
                    {target}
                  </option>
                ))}
              </select>
            </label>

            {isEdit && (
              <label className="owner-field">
                Status produk
                <select
                  name="status_produk"
                  value={draft.status_produk}
                  onChange={change}
                >
                  <option value="Dijual">Dijual</option>
                  <option value="Tidak Dijual">Tidak Dijual</option>
                </select>
              </label>
            )}
          </div>

          {error && (
            <div
              className="owner-callout staff-callout-danger"
              role="alert"
              style={{ marginTop: "16px" }}
            >
              <strong>Gagal menyimpan produk</strong>
              {error}
            </div>
          )}

          <div className="owner-actions-row" style={{ marginTop: "20px" }}>
            <button className="button" type="submit" disabled={saving}>
              {saving ? "Menyimpan..." : "Simpan produk"}
            </button>
            <button
              className="button button-outline"
              type="button"
              disabled={saving}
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
  const rows = products.filter((product) => {
    if (statusFilter && product.status_produk !== statusFilter) return false;
    if (!keyword) return true;
    return `${product.sku} ${product.nama_produk} ${product.merek} ${product.nama_kategori}`
      .toLowerCase()
      .includes(keyword);
  });

  function actionButtons(product) {
    const deleting = deletingId === product.id_produk;
    return (
      <div className="owner-actions-row" style={{ margin: 0 }}>
        <button
          className="button button-outline"
          type="button"
          aria-label={`Ubah ${product.nama_produk}`}
          disabled={deleting}
          onClick={() => openEdit(product)}
        >
          Ubah
        </button>
        <button
          className="button button-outline"
          type="button"
          aria-label={`Hapus ${product.nama_produk}`}
          disabled={deletingId !== null}
          onClick={() => handleDelete(product)}
        >
          {deleting ? "Menghapus..." : "Hapus"}
        </button>
      </div>
    );
  }

  return (
    <section className="owner-section">
      <div className="owner-header-block">
        <div className="workspace-accent" />
        <p className="eyebrow">MASTER PRODUK</p>
        <h1>Produk</h1>
        <p className="muted">
          Daftar produk lintas lokasi. Status &ldquo;Tidak Dijual&rdquo;
          menyembunyikan produk dari katalog publik tanpa menghapus riwayat
          transaksi.
        </p>
      </div>

      <div className="owner-toolbar">
        <label className="owner-field" style={{ maxWidth: "360px" }}>
          Cari nama, merek, atau SKU
          <input
            type="search"
            placeholder="Contoh: GP-078 atau Bandai"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </label>

        <label className="owner-field" style={{ maxWidth: "200px" }}>
          Status
          <select
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
          >
            <option value="">Semua status</option>
            <option value="Dijual">Dijual</option>
            <option value="Tidak Dijual">Tidak Dijual</option>
          </select>
        </label>

        <button className="button" type="button" onClick={openCreate}>
          Tambah produk
        </button>
      </div>

      {notice && (
        <div className="owner-callout owner-callout-success" role="status">
          <strong>Berhasil</strong>
          {notice}
        </div>
      )}

      {deleteError && (
        <div className="owner-callout staff-callout-danger" role="alert">
          <strong>Tidak dapat menghapus produk</strong>
          {deleteError}
        </div>
      )}

      {loading && products.length === 0 ? (
        <p className="muted">Memuat daftar produk...</p>
      ) : rows.length === 0 ? (
        <p className="muted">Produk tidak ditemukan.</p>
      ) : (
        <>
          <div className="dashboard-table">
            <table>
              <thead>
                <tr>
                  <th>SKU</th>
                  <th>Produk</th>
                  <th>Harga jual</th>
                  <th>Usia</th>
                  <th>Status</th>
                  <th>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((product) => (
                  <tr key={product.id_produk}>
                    <td>
                      <strong>{product.sku}</strong>
                    </td>
                    <td>
                      <strong>{product.nama_produk}</strong>
                      <div className="small muted">
                        {product.merek} · {product.nama_kategori}
                      </div>
                    </td>
                    <td>{formatRupiah(product.harga_jual)}</td>
                    <td>{formatRentangUsia(product.rentang_usia)}</td>
                    <td>
                      <span
                        className={`status status-${
                          product.status_produk === "Dijual"
                            ? "success"
                            : "danger"
                        }`}
                      >
                        {product.status_produk}
                      </span>
                    </td>
                    <td>{actionButtons(product)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="dashboard-mobile-cards">
            {rows.map((product) => (
              <article key={product.id_produk}>
                <h3>{product.nama_produk}</h3>
                <div className="staff-kv-list">
                  <div className="staff-kv-row">
                    <span>SKU</span>
                    <strong>{product.sku}</strong>
                  </div>
                  <div className="staff-kv-row">
                    <span>Merek / Kategori</span>
                    <span>
                      {product.merek} · {product.nama_kategori}
                    </span>
                  </div>
                  <div className="staff-kv-row">
                    <span>Harga jual</span>
                    <strong>{formatRupiah(product.harga_jual)}</strong>
                  </div>
                  <div className="staff-kv-row">
                    <span>Status</span>
                    <span
                      className={`status status-${
                        product.status_produk === "Dijual"
                          ? "success"
                          : "danger"
                      }`}
                    >
                      {product.status_produk}
                    </span>
                  </div>
                </div>
                {actionButtons(product)}
              </article>
            ))}
          </div>
        </>
      )}
    </section>
  );
}
