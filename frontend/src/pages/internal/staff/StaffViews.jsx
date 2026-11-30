import { useState } from "react";

export function getStockMeta(item) {
  const ready =
    typeof item.stok_tersedia === "number"
      ? item.stok_tersedia
      : Math.max(0, item.stok_total - item.stok_disisihkan);

  if (item.stok_total === 0 || ready === 0) {
    return { ready, badge: "Habis", note: "Habis", tone: "danger" };
  }
  if (item.menipis || ready <= item.batas_stok_minimum) {
    return {
      ready,
      badge: "Rendah",
      note: "Mencapai atau di bawah minimum",
      tone: "warning",
    };
  }
  return { ready, badge: "Cukup", note: "Cukup", tone: "success" };
}

export function formatWaktuPembaruan(isoString) {
  if (!isoString) return "—";
  const tanggal = new Date(isoString);
  if (Number.isNaN(tanggal.getTime())) return isoString;
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(tanggal);
}

function StatusBadge({ tone, label }) {
  return <span className={`status status-${tone}`}>{label}</span>;
}

/* 1. DASHBOARD STAF PERSEDIAAN */
export function StaffDashboardView({
  items,
  stats,
  locationLabel,
  go,
  onOpenEdit,
}) {
  // Prioritaskan rak yang habis/rendah di atas agar langsung terlihat oleh staf.
  const highlighted = [...items]
    .sort((a, b) => {
      const aUrgent = a.stok_tersedia === 0 ? 0 : a.menipis ? 1 : 2;
      const bUrgent = b.stok_tersedia === 0 ? 0 : b.menipis ? 1 : 2;
      if (aUrgent !== bUrgent) return aUrgent - bUrgent;
      return (b.diperbarui_pada || "").localeCompare(a.diperbarui_pada || "");
    })
    .slice(0, 6);

  return (
    <div className="owner-section">
      <div className="owner-header-block">
        <div className="workspace-accent" />
        <p className="eyebrow">DASHBOARD STAF PERSEDIAAN</p>
        <h1>{locationLabel}</h1>
        <p className="muted">
          Ringkasan rak dan stok aktual di lokasi penempatan
        </p>
      </div>

      <div className="metric-grid">
        <section className="metric">
          <p>Stok siap jual</p>
          <h2>{stats.totalReady} unit</h2>
          <p className="small">Akumulasi rak di lokasi ini</p>
        </section>
        <section className="metric">
          <p>Perlu ditinjau</p>
          <h2>{stats.needReview} posisi rak</h2>
          <p className="small">Stok rendah atau habis</p>
        </section>
        <section className="metric">
          <p>Produk tercatat</p>
          <h2>{stats.uniqueProducts} mainan</h2>
          <p className="small">{stats.totalRacks} posisi rak di lokasi</p>
        </section>
      </div>

      <div>
        <h2 className="workspace-heading">Akses cepat</h2>
        <div className="quick-actions" style={{ "--action-count": 3 }}>
          <section>
            <h3>Produk</h3>
            <p>Tambah atau perbarui data master produk mainan.</p>
            <button
              type="button"
              className="button button-outline"
              onClick={() => go("/internal/staff/produk")}
            >
              Buka produk
            </button>
          </section>
          <section>
            <h3>Persediaan</h3>
            <p>Lihat stok total, disisihkan, dan siap jual per rak.</p>
            <button
              type="button"
              className="button button-outline"
              onClick={() => go("/internal/staff/persediaan")}
            >
              Buka persediaan
            </button>
          </section>
          <section>
            <h3>Pembaruan stok</h3>
            <p>Lihat catatan petugas yang terakhir memperbarui stok.</p>
            <button
              type="button"
              className="button button-outline"
              onClick={() => go("/internal/staff/pembaruan")}
            >
              Buka pembaruan stok
            </button>
          </section>
        </div>
      </div>

      <div>
        <h2 className="workspace-heading">Stok dan status rak</h2>
        {highlighted.length === 0 ? (
          <p className="muted">
            Belum ada catatan persediaan di lokasi ini. Tambahkan stok rak dari
            menu Persediaan.
          </p>
        ) : (
          <>
            <div className="dashboard-table">
              <table>
                <thead>
                  <tr>
                    <th>Produk / rak</th>
                    <th>Total</th>
                    <th>Disisihkan</th>
                    <th>Siap jual</th>
                    <th>Terakhir diperbarui</th>
                    <th>Status</th>
                    <th>Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {highlighted.map((item) => {
                    const meta = getStockMeta(item);
                    return (
                      <tr key={item.id_persediaan}>
                        <td>
                          <strong>
                            {item.nama_produk} · {item.kode_rak}
                          </strong>
                          <div className="small muted">{item.sku}</div>
                        </td>
                        <td>{item.stok_total}</td>
                        <td>{item.stok_disisihkan}</td>
                        <td>{meta.ready}</td>
                        <td>
                          {item.diperbarui_oleh} ·{" "}
                          {formatWaktuPembaruan(item.diperbarui_pada)}
                        </td>
                        <td>
                          <StatusBadge tone={meta.tone} label={meta.badge} />
                        </td>
                        <td>
                          <button
                            type="button"
                            className="button button-outline"
                            onClick={() => onOpenEdit(item.id_persediaan)}
                          >
                            Buka stok
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="dashboard-mobile-cards">
              {highlighted.map((item) => {
                const meta = getStockMeta(item);
                return (
                  <article key={item.id_persediaan}>
                    <h3>
                      {item.nama_produk} · {item.kode_rak}
                    </h3>
                    <div className="staff-kv-list">
                      <div className="staff-kv-row">
                        <span>Total</span>
                        <strong>{item.stok_total}</strong>
                      </div>
                      <div className="staff-kv-row">
                        <span>Disisihkan</span>
                        <strong>{item.stok_disisihkan}</strong>
                      </div>
                      <div className="staff-kv-row">
                        <span>Siap jual</span>
                        <strong>{meta.ready}</strong>
                      </div>
                      <div className="staff-kv-row">
                        <span>Terakhir diperbarui</span>
                        <span>
                          {item.diperbarui_oleh} ·{" "}
                          {formatWaktuPembaruan(item.diperbarui_pada)}
                        </span>
                      </div>
                      <div className="staff-kv-row">
                        <span>Status</span>
                        <StatusBadge tone={meta.tone} label={meta.badge} />
                      </div>
                    </div>
                    <button
                      type="button"
                      className="button button-outline staff-card-action"
                      onClick={() => onOpenEdit(item.id_persediaan)}
                    >
                      Buka stok
                    </button>
                  </article>
                );
              })}
            </div>
          </>
        )}
      </div>

      <section className="staff-access">
        <h3>Akses staf persediaan</h3>
        <p>
          Staf menangani produk serta stok dan rak di lokasi penempatan. Nota
          pelanggan, pembayaran, dan laporan penjualan tersedia bagi peran yang
          berwenang.
        </p>
      </section>
    </div>
  );
}

/* 2. PERSEDIAAN LOKASI + TAMBAH STOK RAK */
export function StaffInventoryLocationView({
  items,
  products,
  stats,
  locationLabel,
  onOpenEdit,
  onCreateStock,
}) {
  const [query, setQuery] = useState("");
  const [onlyLow, setOnlyLow] = useState(false);
  const [showAddForm, setShowAddForm] = useState(false);
  const [form, setForm] = useState({
    id_produk: "",
    kode_rak: "",
    stok_total: "0",
    stok_disisihkan: "0",
    batas_stok_minimum: "0",
    biaya_rata_rata: "0",
  });
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");
  const [notice, setNotice] = useState("");

  const keyword = query.trim().toLowerCase();

  const filtered = items.filter((item) => {
    if (onlyLow && !item.menipis && item.stok_tersedia > 0) return false;
    if (!keyword) return true;
    return `${item.nama_produk} ${item.sku} ${item.kode_rak}`
      .toLowerCase()
      .includes(keyword);
  });

  async function handleAddSubmit(e) {
    e.preventDefault();
    if (saving) return;

    const total = Number(form.stok_total);
    const reserved = Number(form.stok_disisihkan);
    const minStock = Number(form.batas_stok_minimum);
    const cost = Number(form.biaya_rata_rata || 0);

    if (!form.id_produk) {
      setFormError("Pilih produk terlebih dahulu.");
      return;
    }
    if (!form.kode_rak.trim()) {
      setFormError("Kode rak wajib diisi.");
      return;
    }
    if (
      Number.isNaN(total) ||
      Number.isNaN(reserved) ||
      Number.isNaN(minStock) ||
      Number.isNaN(cost) ||
      total < 0 ||
      reserved < 0 ||
      minStock < 0 ||
      cost < 0
    ) {
      setFormError("Semua angka stok dan biaya harus 0 atau lebih.");
      return;
    }
    if (reserved > total) {
      setFormError("Stok disisihkan tidak boleh melebihi stok total.");
      return;
    }

    setSaving(true);
    setFormError("");
    try {
      const created = await onCreateStock({
        id_produk: Number(form.id_produk),
        kode_rak: form.kode_rak.trim().toUpperCase(),
        stok_total: total,
        stok_disisihkan: reserved,
        batas_stok_minimum: minStock,
        biaya_rata_rata: cost,
      });
      setShowAddForm(false);
      setForm({
        id_produk: "",
        kode_rak: "",
        stok_total: "0",
        stok_disisihkan: "0",
        batas_stok_minimum: "0",
        biaya_rata_rata: "0",
      });
      setNotice(
        `Persediaan ${created.nama_produk} di rak ${created.kode_rak} berhasil ditambahkan.`,
      );
    } catch (err) {
      setFormError(err.message || "Gagal menambahkan persediaan.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="owner-section">
      <div className="owner-header-block">
        <div className="workspace-accent" />
        <p className="eyebrow">PERSEDIAAN · {locationLabel.toUpperCase()}</p>
        <h1>Stok yang jelas, toko lebih siap.</h1>
        <p className="muted">Siap jual = stok total − stok disisihkan.</p>
      </div>

      {/* Ringkasan Desktop */}
      <div className="metric-grid staff-metric-desktop">
        <section className="metric">
          <p>Stok siap jual</p>
          <h2>{stats.totalReady} unit</h2>
          <p className="small">Akumulasi seluruh rak</p>
        </section>
        <section className="metric">
          <p>Perlu ditinjau</p>
          <h2>{stats.needReview} posisi rak</h2>
          <p className="small">Stok rendah / habis</p>
        </section>
        <section className="metric">
          <p>Produk tercatat</p>
          <h2>{stats.uniqueProducts} mainan</h2>
          <p className="small">{stats.totalRacks} catatan persediaan</p>
        </section>
      </div>

      {/* Ringkasan Mobile */}
      <section className="staff-summary-mobile">
        <h3>Ringkasan stok</h3>
        <div className="staff-kv-list" style={{ margin: 0 }}>
          <div className="staff-kv-row">
            <span>Siap jual</span>
            <strong>{stats.totalReady} unit</strong>
          </div>
          <div className="staff-kv-row">
            <span>Perlu ditinjau</span>
            <strong>{stats.needReview} posisi rak</strong>
          </div>
          <div className="staff-kv-row">
            <span>Produk tercatat</span>
            <strong>
              {stats.uniqueProducts} mainan · {stats.totalRacks} posisi
            </strong>
          </div>
        </div>
      </section>

      {notice && (
        <div className="owner-callout owner-callout-success" role="status">
          <strong>Persediaan ditambahkan</strong>
          {notice}
        </div>
      )}

      {showAddForm && (
        <form className="owner-card" onSubmit={handleAddSubmit}>
          <h2 className="workspace-heading" style={{ marginTop: 0 }}>
            Tambah stok rak baru
          </h2>
          <div className="owner-form-grid">
            <label className="owner-field owner-form-full">
              Produk
              <select
                value={form.id_produk}
                onChange={(e) => {
                  setForm((prev) => ({ ...prev, id_produk: e.target.value }));
                  setFormError("");
                }}
                required
              >
                <option value="">Pilih produk</option>
                {products.map((p) => (
                  <option key={p.id_produk} value={p.id_produk}>
                    {p.sku} — {p.nama_produk}
                  </option>
                ))}
              </select>
            </label>

            <label className="owner-field">
              Kode rak
              <input
                type="text"
                maxLength={20}
                placeholder="Contoh: R-01"
                value={form.kode_rak}
                onChange={(e) => {
                  setForm((prev) => ({ ...prev, kode_rak: e.target.value }));
                  setFormError("");
                }}
                required
              />
            </label>

            <label className="owner-field">
              Stok total
              <input
                type="number"
                min="0"
                value={form.stok_total}
                onChange={(e) => {
                  setForm((prev) => ({ ...prev, stok_total: e.target.value }));
                  setFormError("");
                }}
                required
              />
            </label>

            <label className="owner-field">
              Stok disisihkan
              <input
                type="number"
                min="0"
                value={form.stok_disisihkan}
                onChange={(e) => {
                  setForm((prev) => ({
                    ...prev,
                    stok_disisihkan: e.target.value,
                  }));
                  setFormError("");
                }}
                required
              />
            </label>

            <label className="owner-field">
              Batas stok minimum
              <input
                type="number"
                min="0"
                value={form.batas_stok_minimum}
                onChange={(e) => {
                  setForm((prev) => ({
                    ...prev,
                    batas_stok_minimum: e.target.value,
                  }));
                  setFormError("");
                }}
                required
              />
            </label>

            <label className="owner-field">
              Biaya rata-rata (Rp)
              <input
                type="number"
                min="0"
                step="0.01"
                value={form.biaya_rata_rata}
                onChange={(e) => {
                  setForm((prev) => ({
                    ...prev,
                    biaya_rata_rata: e.target.value,
                  }));
                  setFormError("");
                }}
                required
              />
            </label>
          </div>

          {formError && (
            <div
              className="owner-callout staff-callout-danger"
              role="alert"
              style={{ marginTop: "16px" }}
            >
              <strong>Gagal menyimpan</strong>
              {formError}
            </div>
          )}

          <div className="owner-actions-row" style={{ marginTop: "16px" }}>
            <button type="submit" className="button" disabled={saving}>
              {saving ? "Menyimpan..." : "Simpan rak baru"}
            </button>
            <button
              type="button"
              className="button button-outline"
              disabled={saving}
              onClick={() => {
                setShowAddForm(false);
                setFormError("");
              }}
            >
              Batal
            </button>
          </div>
        </form>
      )}

      <div className="owner-toolbar">
        <div className="owner-field" style={{ maxWidth: "360px" }}>
          <label htmlFor="staff-search-rack">Cari produk / rak</label>
          <input
            id="staff-search-rack"
            type="search"
            placeholder="Nama mainan, SKU, atau kode rak"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>

        <label className="owner-field" style={{ maxWidth: "220px" }}>
          Filter stok
          <select
            value={onlyLow ? "menipis" : "semua"}
            onChange={(e) => setOnlyLow(e.target.value === "menipis")}
          >
            <option value="semua">Semua rak</option>
            <option value="menipis">Stok rendah / habis saja</option>
          </select>
        </label>

        <button
          type="button"
          className="button"
          onClick={() => {
            setShowAddForm((prev) => !prev);
            setNotice("");
            setFormError("");
          }}
        >
          {showAddForm ? "Tutup form" : "Tambah stok rak"}
        </button>
      </div>

      <div className="dashboard-table">
        <table>
          <thead>
            <tr>
              <th>Produk / rak</th>
              <th>Total</th>
              <th>Disisihkan</th>
              <th>Siap jual</th>
              <th>Batas min.</th>
              <th>Keterangan</th>
              <th>Aksi</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((item) => {
              const meta = getStockMeta(item);
              return (
                <tr key={item.id_persediaan}>
                  <td>
                    <strong>
                      {item.nama_produk} · {item.kode_rak}
                    </strong>
                    <div className="small muted">{item.sku}</div>
                  </td>
                  <td>{item.stok_total}</td>
                  <td>{item.stok_disisihkan}</td>
                  <td>{meta.ready}</td>
                  <td>{item.batas_stok_minimum}</td>
                  <td>
                    <StatusBadge tone={meta.tone} label={meta.note} />
                  </td>
                  <td>
                    <button
                      type="button"
                      className="button button-outline"
                      onClick={() => onOpenEdit(item.id_persediaan)}
                    >
                      Ubah stok
                    </button>
                  </td>
                </tr>
              );
            })}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={7} className="muted">
                  Tidak ada produk atau kode rak yang cocok.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="dashboard-mobile-cards">
        {filtered.map((item) => {
          const meta = getStockMeta(item);
          return (
            <article key={item.id_persediaan}>
              <h3>
                {item.nama_produk} · {item.kode_rak}
              </h3>
              <div className="staff-kv-list">
                <div className="staff-kv-row">
                  <span>SKU</span>
                  <span>{item.sku}</span>
                </div>
                <div className="staff-kv-row">
                  <span>Stok total</span>
                  <strong>{item.stok_total}</strong>
                </div>
                <div className="staff-kv-row">
                  <span>Stok disisihkan</span>
                  <strong>{item.stok_disisihkan}</strong>
                </div>
                <div className="staff-kv-row">
                  <span>Siap jual</span>
                  <strong>{meta.ready}</strong>
                </div>
                <div className="staff-kv-row">
                  <span>Keterangan</span>
                  <StatusBadge tone={meta.tone} label={meta.note} />
                </div>
              </div>
              <button
                type="button"
                className="button button-outline staff-card-action"
                onClick={() => onOpenEdit(item.id_persediaan)}
              >
                Ubah stok
              </button>
            </article>
          );
        })}
      </div>
    </div>
  );
}

/* 3. PERBARUI PERSEDIAAN (PATCH /api/internal/persediaan/{id}) */
export function StaffUpdateStockView({
  item,
  items,
  locationLabel,
  actorLabel,
  onSelectItem,
  onSave,
  go,
}) {
  const [total, setTotal] = useState(String(item.stok_total));
  const [reserved, setReserved] = useState(String(item.stok_disisihkan));
  const [minStock, setMinStock] = useState(String(item.batas_stok_minimum));
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [savedNotice, setSavedNotice] = useState(false);

  const numTotal = Number(total);
  const numReserved = Number(reserved);
  const numMin = Number(minStock);

  const invalidNumbers =
    total === "" ||
    reserved === "" ||
    minStock === "" ||
    Number.isNaN(numTotal) ||
    Number.isNaN(numReserved) ||
    Number.isNaN(numMin) ||
    !Number.isInteger(numTotal) ||
    !Number.isInteger(numReserved) ||
    !Number.isInteger(numMin) ||
    numTotal < 0 ||
    numReserved < 0 ||
    numMin < 0;

  const exceedsTotal = !invalidNumbers && numReserved > numTotal;
  const readyCount =
    invalidNumbers || exceedsTotal ? 0 : numTotal - numReserved;

  async function handleSubmit(e) {
    e.preventDefault();
    if (saving || invalidNumbers || exceedsTotal) return;

    setSaving(true);
    setErrorMsg("");
    setSavedNotice(false);
    try {
      await onSave(item.id_persediaan, {
        stok_total: numTotal,
        stok_disisihkan: numReserved,
        batas_stok_minimum: numMin,
      });
      setSavedNotice(true);
    } catch (err) {
      setErrorMsg(err.message || "Gagal memperbarui stok ke server.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="owner-section">
      <div className="owner-header-block">
        <div className="workspace-accent" />
        <p className="eyebrow">PERBARUI STOK</p>
        <h1>
          {item.nama_produk} · Rak {item.kode_rak}
        </h1>
        <p className="muted">
          {locationLabel} · SKU {item.sku}
        </p>
      </div>

      {items.length > 1 && (
        <div className="owner-toolbar">
          <label className="owner-field" style={{ maxWidth: "420px" }}>
            Pilih posisi rak lain
            <select
              value={item.id_persediaan}
              onChange={(e) => onSelectItem(Number(e.target.value))}
            >
              {items.map((entry) => (
                <option key={entry.id_persediaan} value={entry.id_persediaan}>
                  {entry.sku} · {entry.nama_produk} (Rak {entry.kode_rak})
                </option>
              ))}
            </select>
          </label>
        </div>
      )}

      <form className="owner-card" onSubmit={handleSubmit}>
        <div className="owner-form-grid">
          <div className="owner-field owner-form-full">
            <label htmlFor="staff-prod-name">Produk</label>
            <input
              id="staff-prod-name"
              type="text"
              value={`${item.nama_produk} (${item.sku})`}
              readOnly
            />
          </div>

          <div className="owner-field">
            <label htmlFor="staff-rack-code">Kode rak</label>
            <input
              id="staff-rack-code"
              type="text"
              value={item.kode_rak}
              readOnly
            />
          </div>

          <div className="owner-field">
            <label htmlFor="staff-stock-total">Stok total</label>
            <input
              id="staff-stock-total"
              type="number"
              min="0"
              step="1"
              value={total}
              onChange={(e) => {
                setTotal(e.target.value);
                setSavedNotice(false);
                setErrorMsg("");
              }}
            />
          </div>

          <div className="owner-field">
            <label htmlFor="staff-stock-reserved">Stok disisihkan</label>
            <input
              id="staff-stock-reserved"
              type="number"
              min="0"
              step="1"
              value={reserved}
              onChange={(e) => {
                setReserved(e.target.value);
                setSavedNotice(false);
                setErrorMsg("");
              }}
            />
          </div>

          <div className="owner-field">
            <label htmlFor="staff-stock-min">Batas stok minimum</label>
            <input
              id="staff-stock-min"
              type="number"
              min="0"
              step="1"
              value={minStock}
              onChange={(e) => {
                setMinStock(e.target.value);
                setSavedNotice(false);
                setErrorMsg("");
              }}
            />
          </div>

          <div
            className={`owner-callout owner-form-full ${
              exceedsTotal || invalidNumbers ? "staff-callout-danger" : ""
            }`}
          >
            <strong>
              {exceedsTotal
                ? "Stok disisihkan melebihi stok total"
                : invalidNumbers
                  ? "Isi angka stok dengan bilangan bulat minimal 0"
                  : `${readyCount} produk siap jual`}
            </strong>
            Stok disisihkan adalah bagian dari stok total. Jumlahnya tidak boleh
            melebihi stok total.
          </div>
        </div>

        {errorMsg && (
          <div
            className="owner-callout staff-callout-danger"
            role="alert"
            style={{ marginTop: "16px" }}
          >
            <strong>Gagal menyimpan perubahan</strong>
            {errorMsg}
          </div>
        )}

        {savedNotice && (
          <div
            className="owner-callout owner-callout-success"
            role="status"
            style={{ marginTop: "16px" }}
          >
            <strong>Perubahan tersimpan ke database</strong>
            Stok rak {item.kode_rak} telah diperbarui di server.
          </div>
        )}

        <div className="owner-actions-row" style={{ marginTop: "20px" }}>
          <button
            type="submit"
            className="button"
            disabled={saving || invalidNumbers || exceedsTotal}
          >
            {saving ? "Menyimpan..." : "Simpan perubahan"}
          </button>
          <button
            type="button"
            className="button button-outline"
            disabled={saving}
            onClick={() => go("/internal/staff/persediaan")}
          >
            Kembali ke persediaan
          </button>
        </div>

        <p className="staff-helper-note">
          Pembaruan dicatat otomatis oleh server atas akun yang sedang masuk:{" "}
          {actorLabel}.
        </p>
      </form>
    </div>
  );
}

/* 4. PEMBARUAN TERAKHIR STOK */
export function StaffStockAuditView({ items, locationLabel, go, onOpenEdit }) {
  const auditRows = [...items].sort((a, b) =>
    (b.diperbarui_pada || "").localeCompare(a.diperbarui_pada || ""),
  );

  return (
    <div className="owner-section">
      <div className="owner-header-block">
        <div className="workspace-accent" />
        <p className="eyebrow">PEMBARUAN STOK</p>
        <h1>Siapa terakhir memperbarui stok?</h1>
        <p className="muted">{locationLabel} · Urut dari pembaruan terbaru</p>
      </div>

      <div className="owner-callout">
        <strong>Catatan terakhir per rak</strong>
        Menampilkan waktu dan petugas pembaruan terakhir untuk setiap rak sesuai
        database. Ini bukan riwayat lengkap perpindahan stok.
      </div>

      <div>
        <h2 className="workspace-heading">Pembaruan terakhir</h2>
        {auditRows.length === 0 ? (
          <p className="muted">Belum ada catatan persediaan di lokasi ini.</p>
        ) : (
          <>
            <div className="dashboard-table">
              <table>
                <thead>
                  <tr>
                    <th>Produk / rak</th>
                    <th>Total</th>
                    <th>Disisihkan</th>
                    <th>Siap jual</th>
                    <th>Petugas · waktu</th>
                    <th>Status</th>
                    <th>Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {auditRows.map((item) => {
                    const meta = getStockMeta(item);
                    return (
                      <tr key={item.id_persediaan}>
                        <td>
                          <strong>
                            {item.nama_produk} · {item.kode_rak}
                          </strong>
                          <div className="small muted">{item.sku}</div>
                        </td>
                        <td>{item.stok_total}</td>
                        <td>{item.stok_disisihkan}</td>
                        <td>{meta.ready}</td>
                        <td>
                          {item.diperbarui_oleh} ·{" "}
                          {formatWaktuPembaruan(item.diperbarui_pada)}
                        </td>
                        <td>
                          <StatusBadge tone={meta.tone} label={meta.badge} />
                        </td>
                        <td>
                          <button
                            type="button"
                            className="button button-outline"
                            onClick={() => onOpenEdit(item.id_persediaan)}
                          >
                            Buka stok
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="dashboard-mobile-cards">
              {auditRows.map((item) => {
                const meta = getStockMeta(item);
                return (
                  <article key={item.id_persediaan}>
                    <h3>
                      {item.nama_produk} · {item.kode_rak}
                    </h3>
                    <div className="staff-kv-list">
                      <div className="staff-kv-row">
                        <span>Total</span>
                        <strong>{item.stok_total}</strong>
                      </div>
                      <div className="staff-kv-row">
                        <span>Disisihkan</span>
                        <strong>{item.stok_disisihkan}</strong>
                      </div>
                      <div className="staff-kv-row">
                        <span>Siap jual</span>
                        <strong>{meta.ready}</strong>
                      </div>
                      <div className="staff-kv-row">
                        <span>Petugas · waktu</span>
                        <span>
                          {item.diperbarui_oleh} ·{" "}
                          {formatWaktuPembaruan(item.diperbarui_pada)}
                        </span>
                      </div>
                      <div className="staff-kv-row">
                        <span>Status</span>
                        <StatusBadge tone={meta.tone} label={meta.badge} />
                      </div>
                    </div>
                    <button
                      type="button"
                      className="button button-outline staff-card-action"
                      onClick={() => onOpenEdit(item.id_persediaan)}
                    >
                      Buka stok
                    </button>
                  </article>
                );
              })}
            </div>
          </>
        )}
      </div>

      <div className="owner-actions-row">
        <button
          type="button"
          className="button button-outline"
          onClick={() => go("/internal/staff/persediaan")}
        >
          Kembali ke persediaan
        </button>
      </div>
    </div>
  );
}
