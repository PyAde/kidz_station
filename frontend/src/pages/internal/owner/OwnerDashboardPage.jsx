import InternalLayout from "../../../layouts/InternalLayout.jsx";
import { dashboards } from "../../../data/dashboardExamples.js";
import {
  OwnerAccessView,
  OwnerInventoryView,
  OwnerProductFormView,
  OwnerProductsView,
  OwnerSalesReportView,
  OwnerSummaryView,
  OwnerTransactionDetailView,
  OwnerTransactionsView,
} from "./OwnerViews.jsx";

const NAV_TO_PATH = {
  Dashboard: "/pratinjau/owner",
  "Ringkasan usaha": "/pratinjau/owner/ringkasan",
  Transaksi: "/pratinjau/owner/transaksi",
  "Laporan penjualan": "/pratinjau/owner/laporan",
  "Penjualan & laba kotor": "/pratinjau/owner/laporan",
  Persediaan: "/pratinjau/owner/persediaan",
  "Persediaan semua lokasi": "/pratinjau/owner/persediaan",
  Produk: "/pratinjau/owner/produk",
  "Produk & rentang usia": "/pratinjau/owner/produk",
  "Akun & akses": "/pratinjau/owner/akses",
};

function go(targetPath) {
  window.location.hash = `#${targetPath}`;
}

function getActiveNav(path, navList) {
  if (path.startsWith("/pratinjau/owner/transaksi")) return "Transaksi";
  if (path === "/pratinjau/owner/laporan") {
    return navList.includes("Laporan penjualan")
      ? "Laporan penjualan"
      : "Penjualan & laba kotor";
  }
  if (path === "/pratinjau/owner/persediaan") {
    return navList.includes("Persediaan")
      ? "Persediaan"
      : "Persediaan semua lokasi";
  }
  if (path.startsWith("/pratinjau/owner/produk")) {
    return navList.includes("Produk") ? "Produk" : "Produk & rentang usia";
  }
  if (path === "/pratinjau/owner/akses") return "Akun & akses";
  if (path === "/pratinjau/owner/ringkasan") {
    return navList.includes("Ringkasan usaha") ? "Ringkasan usaha" : navList[0];
  }
  return navList[0];
}

function Status({ value }) {
  const tone = value === "Selesai" ? "success" : "warning";
  return <span className={`status status-${tone}`}>{value}</span>;
}

export default function OwnerDashboardPage({ path = "/pratinjau/owner" }) {
  const baseDesign = dashboards.owner;
  const design = {
    ...baseDesign,
    nav: [
      "Dashboard",
      "Ringkasan usaha",
      "Transaksi",
      "Laporan penjualan",
      "Persediaan",
      "Produk",
      "Akun & akses",
    ],
  };

  const activeNav = getActiveNav(path, design.nav);

  function handleAction(name) {
    const next = NAV_TO_PATH[name];
    if (next) {
      go(next);
      return;
    }
    if (name.toLowerCase().includes("transaksi"))
      go("/pratinjau/owner/transaksi");
    else if (name.toLowerCase().includes("laporan"))
      go("/pratinjau/owner/laporan");
    else if (
      name.toLowerCase().includes("persediaan") ||
      name.toLowerCase().includes("inventori")
    )
      go("/pratinjau/owner/persediaan");
    else if (name.toLowerCase().includes("produk"))
      go("/pratinjau/owner/produk");
    else if (name.toLowerCase().includes("akses")) go("/pratinjau/owner/akses");
    else if (name.toLowerCase().includes("grafik"))
      go("/pratinjau/owner/ringkasan");
    else if (name.startsWith("TRX-")) go(`/pratinjau/owner/transaksi/${name}`);
  }

  let content;
  if (path === "/pratinjau/owner/ringkasan") {
    content = <OwnerSummaryView go={go} />;
  } else if (path === "/pratinjau/owner/transaksi") {
    content = <OwnerTransactionsView go={go} />;
  } else if (path.startsWith("/pratinjau/owner/transaksi/")) {
    content = <OwnerTransactionDetailView go={go} />;
  } else if (path === "/pratinjau/owner/laporan") {
    content = <OwnerSalesReportView go={go} />;
  } else if (path === "/pratinjau/owner/persediaan") {
    content = <OwnerInventoryView />;
  } else if (path === "/pratinjau/owner/produk") {
    content = <OwnerProductsView go={go} />;
  } else if (path === "/pratinjau/owner/produk/tambah") {
    content = <OwnerProductFormView go={go} isCreate />;
  } else if (path === "/pratinjau/owner/produk/ubah") {
    content = <OwnerProductFormView go={go} isCreate={false} />;
  } else if (path === "/pratinjau/owner/akses") {
    content = <OwnerAccessView />;
  } else {
    content = (
      <>
        <div className="workspace-accent" />
        <p className="eyebrow">DASHBOARD {design.role.toUpperCase()}</p>
        <h1>{design.title}</h1>
        <p className="muted">{design.subtitle}</p>
        <p className="preview-notice">
          Pratinjau desain Figma · Data contoh · Belum terhubung ke login atau
          API.
        </p>

        <div className="metric-grid">
          {design.metrics.map(([name, value, desc]) => (
            <section className="metric" key={name}>
              <p>{name}</p>
              <h2>{value}</h2>
              <p className="small">{desc}</p>
            </section>
          ))}
        </div>

        <h2 className="workspace-heading">Akses cepat</h2>
        <div
          className="quick-actions"
          style={{ "--action-count": design.actions.length }}
        >
          {design.actions.map(([name, desc, label]) => (
            <section key={name}>
              <h3>{name}</h3>
              <p>{desc}</p>
              <button
                type="button"
                className="button button-outline"
                onClick={() => handleAction(label)}
              >
                {label}
              </button>
            </section>
          ))}
        </div>

        <button
          type="button"
          className="button button-outline report-action"
          onClick={() => go("/pratinjau/owner/ringkasan")}
        >
          Grafik penjualan dan lokasi
        </button>

        <h2 className="workspace-heading">{design.tableTitle}</h2>
        <div className="dashboard-table">
          <table>
            <thead>
              <tr>
                {design.columns.map((col) => (
                  <th key={col} scope="col">
                    {col}
                  </th>
                ))}
                <th scope="col">Aksi</th>
              </tr>
            </thead>
            <tbody>
              {design.rows.map((row, i) => (
                <tr key={row[0]}>
                  {row.map((value, j) => (
                    <td key={design.columns[j]}>
                      {["Selesai", "Draft"].includes(value) ? (
                        <Status value={value} />
                      ) : j === 0 ? (
                        <strong>{value}</strong>
                      ) : (
                        value
                      )}
                    </td>
                  ))}
                  <td>
                    {i === 0 ? (
                      <button
                        type="button"
                        className="button button-outline"
                        onClick={() =>
                          go(`/pratinjau/owner/transaksi/${row[0]}`)
                        }
                      >
                        Lihat detail
                      </button>
                    ) : (
                      "—"
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="dashboard-mobile-cards">
          {design.rows.map((row, i) => (
            <article key={row[0]}>
              <h3>{row[0]}</h3>
              {row.slice(1).map((value, j) => (
                <p key={design.columns[j + 1]}>
                  {["Selesai", "Draft"].includes(value) ? (
                    <Status value={value} />
                  ) : (
                    `${design.columns[j + 1]}: ${value}`
                  )}
                </p>
              ))}
              {i === 0 && (
                <button
                  type="button"
                  className="button button-outline"
                  onClick={() => go(`/pratinjau/owner/transaksi/${row[0]}`)}
                >
                  Lihat detail
                </button>
              )}
            </article>
          ))}
        </div>

        <button
          type="button"
          className="button report-action"
          onClick={() => go("/pratinjau/owner/transaksi")}
        >
          Lihat daftar transaksi
        </button>
      </>
    );
  }

  return (
    <InternalLayout
      design={design}
      onAction={handleAction}
      activeNav={activeNav}
    >
      {content}
      <a
        className="button button-outline mobile-logout"
        href="#/internal/login"
      >
        Keluar
      </a>
      <footer className="workspace-footer">
        Kidz Station · Operasional toko · Data simulasi
      </footer>
    </InternalLayout>
  );
}
