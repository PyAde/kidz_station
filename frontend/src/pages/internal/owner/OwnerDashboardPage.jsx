import InternalLayout from "../../../layouts/InternalLayout.jsx";
import { useAuth } from "../../../context/AuthContext.jsx";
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
  Dashboard: "/internal/owner",
  "Ringkasan usaha": "/internal/owner/ringkasan",
  Transaksi: "/internal/owner/transaksi",
  "Laporan penjualan": "/internal/owner/laporan",
  "Penjualan & laba kotor": "/internal/owner/laporan",
  Persediaan: "/internal/owner/persediaan",
  "Persediaan semua lokasi": "/internal/owner/persediaan",
  Produk: "/internal/owner/produk",
  "Produk & rentang usia": "/internal/owner/produk",
  "Akun & akses": "/internal/owner/akses",
};

function go(targetPath) {
  window.location.hash = `#${targetPath}`;
}

function getActiveNav(path, navList) {
  if (path.startsWith("/internal/owner/transaksi")) return "Transaksi";
  if (path === "/internal/owner/laporan") {
    return navList.includes("Laporan penjualan")
      ? "Laporan penjualan"
      : "Penjualan & laba kotor";
  }
  if (path === "/internal/owner/persediaan") {
    return navList.includes("Persediaan")
      ? "Persediaan"
      : "Persediaan semua lokasi";
  }
  if (path.startsWith("/internal/owner/produk")) {
    return navList.includes("Produk") ? "Produk" : "Produk & rentang usia";
  }
  if (path === "/internal/owner/akses") return "Akun & akses";
  if (path === "/internal/owner/ringkasan") {
    return navList.includes("Ringkasan usaha") ? "Ringkasan usaha" : navList[0];
  }
  return navList[0];
}

function Status({ value }) {
  const tone = value === "Selesai" ? "success" : "warning";
  return <span className={`status status-${tone}`}>{value}</span>;
}

export default function OwnerDashboardPage({ path = "/internal/owner" }) {
  const { keluar } = useAuth();
  function keluarDariPortal(event) {
    event.preventDefault();
    keluar();
  }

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
      go("/internal/owner/transaksi");
    else if (name.toLowerCase().includes("laporan"))
      go("/internal/owner/laporan");
    else if (
      name.toLowerCase().includes("persediaan") ||
      name.toLowerCase().includes("inventori")
    )
      go("/internal/owner/persediaan");
    else if (name.toLowerCase().includes("produk"))
      go("/internal/owner/produk");
    else if (name.toLowerCase().includes("akses")) go("/internal/owner/akses");
    else if (name.toLowerCase().includes("grafik"))
      go("/internal/owner/ringkasan");
    else if (name.startsWith("TRX-")) go(`/internal/owner/transaksi/${name}`);
  }

  let content;
  if (path === "/internal/owner/ringkasan") {
    content = <OwnerSummaryView go={go} />;
  } else if (path === "/internal/owner/transaksi") {
    content = <OwnerTransactionsView go={go} />;
  } else if (path.startsWith("/internal/owner/transaksi/")) {
    content = <OwnerTransactionDetailView go={go} />;
  } else if (path === "/internal/owner/laporan") {
    content = <OwnerSalesReportView go={go} />;
  } else if (path === "/internal/owner/persediaan") {
    content = <OwnerInventoryView />;
  } else if (path === "/internal/owner/produk") {
    content = <OwnerProductsView go={go} />;
  } else if (path === "/internal/owner/produk/tambah") {
    content = <OwnerProductFormView go={go} isCreate />;
  } else if (path === "/internal/owner/produk/ubah") {
    content = <OwnerProductFormView go={go} isCreate={false} />;
  } else if (path === "/internal/owner/akses") {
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
          onClick={() => go("/internal/owner/ringkasan")}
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
                          go(`/internal/owner/transaksi/${row[0]}`)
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
                  onClick={() => go(`/internal/owner/transaksi/${row[0]}`)}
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
          onClick={() => go("/internal/owner/transaksi")}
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
        onClick={keluarDariPortal}
      >
        Keluar
      </a>
      <footer className="workspace-footer">
        Kidz Station · Operasional toko · Data simulasi
      </footer>
    </InternalLayout>
  );
}
