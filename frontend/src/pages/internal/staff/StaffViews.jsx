import { useState } from "react";

export function getStockMeta(item) {
  const ready = Math.max(0, item.total - item.reserved);
  if (item.total === 0 || ready === 0) {
    return { ready, badge: "Habis", note: "Habis", tone: "danger" };
  }
  if (ready <= item.minStock) {
    return {
      ready,
      badge: "Rendah",
      note: "Mencapai atau di bawah minimum",
      tone: "warning",
    };
  }
  return { ready, badge: "Cukup", note: "Cukup", tone: "success" };
}

function StatusBadge({ tone, label }) {
  return <span className={`status status-${tone}`}>{label}</span>;
}

/* 1. DASHBOARD STAF PERSEDIAAN — PERSEDIAAN DENPASAR */
export function StaffDashboardView({ items, stats, go, onOpenEdit }) {
  const highlighted = items.filter((item) => item.showInSummary);

  return (
    <div className="owner-section">
      <div className="owner-header-block">
        <div className="workspace-accent" />
        <p className="eyebrow">DASHBOARD STAF PERSEDIAAN</p>
        <h1>Persediaan Denpasar</h1>
        <p className="muted">
          30 Oktober 2026 · Rak dan stok di lokasi penempatan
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
        <div className="quick-actions" style={{ "--action-count": 2 }}>
          <section>
            <h3>Persediaan</h3>
            <p>Lihat stok total, disisihkan, dan siap jual.</p>
            <button
              type="button"
              className="button button-outline"
              onClick={() => go("/pratinjau/staff/persediaan")}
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
              onClick={() => go("/pratinjau/staff/pembaruan")}
            >
              Buka pembaruan stok
            </button>
          </section>
        </div>
      </div>

      <div>
        <h2 className="workspace-heading">Stok dan status rak</h2>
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
              {highlighted.map((item, idx) => {
                const meta = getStockMeta(item);
                return (
                  <tr key={item.id}>
                    <td>
                      <strong>
                        {item.shortName} · {item.rack}
                      </strong>
                    </td>
                    <td>{item.total}</td>
                    <td>{item.reserved}</td>
                    <td>{meta.ready}</td>
                    <td>
                      {item.updatedBy} · {item.updatedAt}
                    </td>
                    <td>
                      <StatusBadge tone={meta.tone} label={meta.badge} />
                    </td>
                    <td>
                      {idx === 0 ? (
                        <button
                          type="button"
                          className="button button-outline"
                          onClick={() => onOpenEdit(item.id)}
                        >
                          Buka stok
                        </button>
                      ) : (
                        "—"
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="dashboard-mobile-cards">
          {highlighted.map((item, idx) => {
            const meta = getStockMeta(item);
            return (
              <article key={item.id}>
                <h3>
                  {item.shortName} · {item.rack}
                </h3>
                <div className="staff-kv-list">
                  <div className="staff-kv-row">
                    <span>Total</span>
                    <strong>{item.total}</strong>
                  </div>
                  <div className="staff-kv-row">
                    <span>Disisihkan</span>
                    <strong>{item.reserved}</strong>
                  </div>
                  <div className="staff-kv-row">
                    <span>Siap jual</span>
                    <strong>{meta.ready}</strong>
                  </div>
                  <div className="staff-kv-row">
                    <span>Terakhir diperbarui</span>
                    <span>
                      {item.updatedBy} · {item.updatedAt}
                    </span>
                  </div>
                  <div className="staff-kv-row">
                    <span>Status</span>
                    <StatusBadge tone={meta.tone} label={meta.badge} />
                  </div>
                </div>
                {idx === 0 && (
                  <button
                    type="button"
                    className="button button-outline staff-card-action"
                    onClick={() => onOpenEdit(item.id)}
                  >
                    Buka stok
                  </button>
                )}
              </article>
            );
          })}
        </div>
      </div>

      <section className="staff-access">
        <h3>Akses staf persediaan</h3>
        <p>
          Staf menangani stok dan rak di lokasi penempatan. Nota pelanggan,
          pembayaran, dan laba tersedia bagi peran yang berwenang.
        </p>
      </section>
    </div>
  );
}

/* 2. PERSEDIAAN LOKASI — STOK YANG JELAS, TOKO LEBIH SIAP */
export function StaffInventoryLocationView({ items, stats, onOpenEdit }) {
  const [query, setQuery] = useState("");
  const keyword = query.trim().toLowerCase();

  const filtered = items.filter((item) => {
    if (!keyword) return true;
    return `${item.productName} ${item.shortName} ${item.sku} ${item.rack}`
      .toLowerCase()
      .includes(keyword);
  });

  return (
    <div className="owner-section">
      <div className="owner-header-block">
        <div className="workspace-accent" />
        <p className="eyebrow">PERSEDIAAN DENPASAR</p>
        <h1>Stok yang jelas, toko lebih siap.</h1>
        <p className="muted">Siap jual = stok total − stok disisihkan.</p>
      </div>

      {/* Ringkasan Desktop */}
      <div className="metric-grid staff-metric-desktop">
        <section className="metric">
          <p>Stok siap jual</p>
          <h2>{stats.totalReady} produk</h2>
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

      <div className="owner-toolbar">
        <div className="owner-field" style={{ maxWidth: "420px" }}>
          <label htmlFor="staff-search-rack">Cari produk / rak</label>
          <input
            id="staff-search-rack"
            type="search"
            placeholder="Nama mainan, SKU, atau kode rak"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
      </div>

      <div className="dashboard-table">
        <table>
          <thead>
            <tr>
              <th>Produk / rak</th>
              <th>Total</th>
              <th>Disisihkan</th>
              <th>Siap jual</th>
              <th>Keterangan</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((item) => {
              const meta = getStockMeta(item);
              return (
                <tr
                  key={item.id}
                  onClick={() => onOpenEdit(item.id)}
                  style={{ cursor: "pointer" }}
                  title="Klik untuk memperbarui stok rak ini"
                >
                  <td>
                    <strong>
                      {item.shortName} · {item.rack}
                    </strong>
                  </td>
                  <td>{item.total}</td>
                  <td>{item.reserved}</td>
                  <td>{meta.ready}</td>
                  <td>{meta.note}</td>
                </tr>
              );
            })}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={5} className="muted">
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
            <article key={item.id}>
              <h3>
                {item.shortName} · {item.rack}
              </h3>
              <div className="staff-kv-list">
                <div className="staff-kv-row">
                  <span>Stok total</span>
                  <strong>{item.total}</strong>
                </div>
                <div className="staff-kv-row">
                  <span>Stok disisihkan</span>
                  <strong>{item.reserved}</strong>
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
                onClick={() => onOpenEdit(item.id)}
              >
                Ubah stok
              </button>
            </article>
          );
        })}
      </div>

      <div className="owner-actions-row">
        <button
          type="button"
          className="button"
          onClick={() => onOpenEdit(items[0].id)}
        >
          Perbarui persediaan
        </button>
      </div>
    </div>
  );
}

/* 3. PERBARUI PERSEDIAAN — GUNDAM · RAK A01 */
export function StaffUpdateStockView({ item, onSave, go }) {
  const [rack, setRack] = useState(item.rack);
  const [total, setTotal] = useState(String(item.total));
  const [reserved, setReserved] = useState(String(item.reserved));
  const [minStock, setMinStock] = useState(String(item.minStock));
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
    numTotal < 0 ||
    numReserved < 0 ||
    numMin < 0;

  const exceedsTotal = !invalidNumbers && numReserved > numTotal;
  const readyCount =
    invalidNumbers || exceedsTotal ? 0 : numTotal - numReserved;

  function handleSubmit(e) {
    e.preventDefault();
    if (invalidNumbers || exceedsTotal || !rack.trim()) return;
    onSave({
      ...item,
      rack: rack.trim().toUpperCase(),
      total: numTotal,
      reserved: numReserved,
      minStock: numMin,
    });
    setSavedNotice(true);
  }

  return (
    <div className="owner-section">
      <div className="owner-header-block">
        <div className="workspace-accent" />
        <p className="eyebrow">PERBARUI STOK</p>
        <h1>
          {item.shortName} · Rak {rack || item.rack}
        </h1>
        <p className="muted">Kidz Station Denpasar</p>
      </div>

      <form className="owner-card" onSubmit={handleSubmit}>
        <div className="owner-form-grid">
          <div className="owner-field owner-form-full">
            <label htmlFor="staff-prod-name">Produk</label>
            <input
              id="staff-prod-name"
              type="text"
              value={item.productName}
              readOnly
            />
          </div>

          <div className="owner-field">
            <label htmlFor="staff-rack-code">Kode rak</label>
            <input
              id="staff-rack-code"
              type="text"
              value={rack}
              onChange={(e) => {
                setRack(e.target.value);
                setSavedNotice(false);
              }}
            />
          </div>

          <div className="owner-field">
            <label htmlFor="staff-stock-total">Stok total</label>
            <input
              id="staff-stock-total"
              type="number"
              min="0"
              value={total}
              onChange={(e) => {
                setTotal(e.target.value);
                setSavedNotice(false);
              }}
            />
          </div>

          <div className="owner-field">
            <label htmlFor="staff-stock-reserved">Stok disisihkan</label>
            <input
              id="staff-stock-reserved"
              type="number"
              min="0"
              value={reserved}
              onChange={(e) => {
                setReserved(e.target.value);
                setSavedNotice(false);
              }}
            />
          </div>

          <div className="owner-field">
            <label htmlFor="staff-stock-min">Batas stok rendah</label>
            <input
              id="staff-stock-min"
              type="number"
              min="0"
              value={minStock}
              onChange={(e) => {
                setMinStock(e.target.value);
                setSavedNotice(false);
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
                  ? "Isi angka stok dengan benar (minimal 0)"
                  : `${readyCount} produk siap jual`}
            </strong>
            Stok disisihkan adalah bagian dari stok total. Jumlahnya tidak boleh
            melebihi stok total.
          </div>
        </div>

        {savedNotice && (
          <div
            className="owner-callout owner-callout-success"
            style={{ marginTop: "16px" }}
          >
            <strong>Perubahan tersimpan pada simulasi</strong>
            Data stok rak {rack.toUpperCase()} telah diperbarui untuk pratinjau
            lokal.
          </div>
        )}

        <div className="owner-actions-row" style={{ marginTop: "20px" }}>
          <button
            type="submit"
            className="button"
            disabled={invalidNumbers || exceedsTotal}
          >
            Simpan perubahan
          </button>
          <button
            type="button"
            className="button button-outline"
            onClick={() => go("/pratinjau/staff/persediaan")}
          >
            Batal
          </button>
        </div>

        <p className="staff-helper-note">
          Pembaruan dicatat atas akun yang sedang masuk: Dewa · Staf gudang.
        </p>
      </form>
    </div>
  );
}

/* 4. PEMBARUAN TERAKHIR STOK — SIAPA TERAKHIR MEMPERBARUI STOK? */
export function StaffStockAuditView({ items, go, onOpenEdit }) {
  const auditRows = items.filter((item) => item.showInSummary);

  return (
    <div className="owner-section">
      <div className="owner-header-block">
        <div className="workspace-accent" />
        <p className="eyebrow">PEMBARUAN STOK</p>
        <h1>Siapa terakhir memperbarui stok?</h1>
        <p className="muted">Kidz Station Denpasar · 30 Oktober 2026</p>
      </div>

      <div className="owner-callout">
        <strong>Catatan terakhir per rak</strong>
        Menampilkan waktu dan petugas pembaruan terakhir untuk setiap rak. Ini
        bukan riwayat lengkap perpindahan stok.
      </div>

      <div>
        <h2 className="workspace-heading">Pembaruan terakhir</h2>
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
              {auditRows.map((item, idx) => {
                const meta = getStockMeta(item);
                return (
                  <tr key={item.id}>
                    <td>
                      <strong>
                        {item.shortName} · {item.rack}
                      </strong>
                    </td>
                    <td>{item.total}</td>
                    <td>{item.reserved}</td>
                    <td>{meta.ready}</td>
                    <td>
                      {item.updatedBy} · {item.updatedAt}
                    </td>
                    <td>
                      <StatusBadge tone={meta.tone} label={meta.badge} />
                    </td>
                    <td>
                      {idx === 0 ? (
                        <button
                          type="button"
                          className="button button-outline"
                          onClick={() => onOpenEdit(item.id)}
                        >
                          Buka stok
                        </button>
                      ) : (
                        "—"
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="dashboard-mobile-cards">
          {auditRows.map((item, idx) => {
            const meta = getStockMeta(item);
            return (
              <article key={item.id}>
                <h3>
                  {item.shortName} · {item.rack}
                </h3>
                <div className="staff-kv-list">
                  <div className="staff-kv-row">
                    <span>Total</span>
                    <strong>{item.total}</strong>
                  </div>
                  <div className="staff-kv-row">
                    <span>Disisihkan</span>
                    <strong>{item.reserved}</strong>
                  </div>
                  <div className="staff-kv-row">
                    <span>Siap jual</span>
                    <strong>{meta.ready}</strong>
                  </div>
                  <div className="staff-kv-row">
                    <span>Petugas · waktu</span>
                    <span>
                      {item.updatedBy} · {item.updatedAt}
                    </span>
                  </div>
                  <div className="staff-kv-row">
                    <span>Status</span>
                    <StatusBadge tone={meta.tone} label={meta.badge} />
                  </div>
                </div>
                {idx === 0 && (
                  <button
                    type="button"
                    className="button button-outline staff-card-action"
                    onClick={() => onOpenEdit(item.id)}
                  >
                    Buka stok
                  </button>
                )}
              </article>
            );
          })}
        </div>
      </div>

      <div className="owner-actions-row">
        <button
          type="button"
          className="button button-outline"
          onClick={() => go("/pratinjau/staff/persediaan")}
        >
          Kembali ke persediaan
        </button>
      </div>
    </div>
  );
}
