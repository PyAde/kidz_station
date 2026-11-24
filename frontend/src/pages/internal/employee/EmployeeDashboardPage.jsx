import { useState } from "react";
import InternalLayout from "../../../layouts/InternalLayout.jsx";
import { dashboards } from "../../../data/dashboardExamples.js";
import {
  computeTransactionTotals,
  EmployeeCreateDraftView,
  EmployeeCustomersView,
  EmployeeOtherStoresStockView,
  EmployeeTransactionDetailView,
  EmployeeTransactionSuccessView,
  EmployeeTransactionsView,
  formatRupiah,
  INITIAL_CUSTOMERS,
  INITIAL_TRANSACTIONS,
} from "./EmployeeViews.jsx";

const NAV_TO_PATH = {
  Dashboard: "/pratinjau/karyawan",
  "Daftar nota": "/pratinjau/karyawan/transaksi",
  "Buat nota": "/pratinjau/karyawan/transaksi/baru",
  Pelanggan: "/pratinjau/karyawan/pelanggan",
  "Stok toko lain": "/pratinjau/karyawan/stok-toko-lain",
};

function go(targetPath) {
  window.location.hash = `#${targetPath}`;
}

function getActiveNav(path) {
  if (path === "/pratinjau/karyawan/transaksi/baru") return "Buat nota";
  if (path.startsWith("/pratinjau/karyawan/transaksi")) return "Daftar nota";
  if (path === "/pratinjau/karyawan/pelanggan") return "Pelanggan";
  if (path === "/pratinjau/karyawan/stok-toko-lain") return "Stok toko lain";
  return "Dashboard";
}

function Status({ value }) {
  const tone =
    value === "Selesai" ? "success" : value === "Dibatalkan" ? "danger" : "warning";
  return <span className={`status status-${tone}`}>{value}</span>;
}

export default function EmployeeDashboardPage({ path = "/pratinjau/karyawan" }) {
  const [transactions, setTransactions] = useState(INITIAL_TRANSACTIONS);
  const [customers] = useState(INITIAL_CUSTOMERS);

  const baseDesign = dashboards.karyawan;
  const design = {
    ...baseDesign,
    nav: ["Dashboard", "Daftar nota", "Buat nota", "Pelanggan", "Stok toko lain"],
  };

  const activeNav = getActiveNav(path);

  function handleAction(name) {
    const next = NAV_TO_PATH[name];
    if (next) {
      go(next);
      return;
    }
    const lower = name.toLowerCase();
    if (lower.includes("nota baru") || lower.includes("buat nota")) {
      go("/pratinjau/karyawan/transaksi/baru");
    } else if (lower.includes("daftar nota") || lower.includes("transaksi")) {
      go("/pratinjau/karyawan/transaksi");
    } else if (lower.includes("pelanggan")) {
      go("/pratinjau/karyawan/pelanggan");
    } else if (lower.includes("stok")) {
      go("/pratinjau/karyawan/stok-toko-lain");
    } else if (name.startsWith("TRX-")) {
      go(`/pratinjau/karyawan/transaksi/${name}`);
    }
  }

  function handleCreateDraft({ customer, items }) {
    const nextNum = String(transactions.length + 1).padStart(3, "0");
    const nomorNota = `TRX-DEMO-${nextNum}`;
    const newTrx = {
      nomor_nota: nomorNota,
      tanggal: "30 Oktober 2026",
      toko: "Kidz Station Denpasar",
      id_pelanggan: customer ? customer.id_pelanggan : null,
      pembeli: customer ? customer.nama_pelanggan : "Nonmember",
      memberKode: customer ? customer.kode_singkat : null,
      saldo_poin_sebelum: customer ? customer.saldo_poin : null,
      status: "Draft",
      created_by: "Sari",
      created_role: "Kasir Denpasar",
      created_at: "11.15",
      updated_by: null,
      updated_role: null,
      updated_at: null,
      metode_pembayaran: "QRIS",
      referensi_pembayaran: "",
      status_penggunaan_poin: customer ? "tidak_gunakan" : "tidak_berlaku",
      potongan_poin: 0,
      poin_digunakan: 0,
      promos: [],
      items,
    };
    setTransactions((prev) => [newTrx, ...prev]);
    return nomorNota;
  }

  function handleFinalizeTransaction(nomorNota, payload) {
    setTransactions((prev) =>
      prev.map((trx) => {
        if (trx.nomor_nota !== nomorNota) return trx;
        return {
          ...trx,
          ...payload,
          status: "Selesai",
          updated_by: "Rani",
          updated_role: "Kasir Denpasar",
          updated_at: "11.20",
        };
      }),
    );
  }

  const draftCount = transactions.filter((t) => t.status === "Draft").length;
  const doneCount = transactions.filter((t) => t.status === "Selesai").length;

  let content;
  if (path === "/pratinjau/karyawan/transaksi") {
    content = <EmployeeTransactionsView transactions={transactions} go={go} />;
  } else if (path === "/pratinjau/karyawan/transaksi/baru") {
    content = (
      <EmployeeCreateDraftView
        customers={customers}
        onCreateDraft={handleCreateDraft}
        go={go}
      />
    );
  } else if (path.startsWith("/pratinjau/karyawan/transaksi/") && path.endsWith("/selesai")) {
    const notaId = path
      .slice("/pratinjau/karyawan/transaksi/".length)
      .replace(/\/selesai$/, "");
    const trx = transactions.find((t) => t.nomor_nota === notaId);
    content = <EmployeeTransactionSuccessView trx={trx} go={go} />;
  } else if (path.startsWith("/pratinjau/karyawan/transaksi/")) {
    const notaId = path.slice("/pratinjau/karyawan/transaksi/".length);
    const trx = transactions.find((t) => t.nomor_nota === notaId);
    content = (
      <EmployeeTransactionDetailView
        key={`${notaId}-${trx?.status || "none"}`}
        trx={trx}
        onFinalizeTransaction={handleFinalizeTransaction}
        go={go}
      />
    );
  } else if (path === "/pratinjau/karyawan/pelanggan") {
    content = <EmployeeCustomersView customers={customers} />;
  } else if (path === "/pratinjau/karyawan/stok-toko-lain") {
    content = <EmployeeOtherStoresStockView />;
  } else {
    content = (
      <>
        <div className="workspace-accent" />
        <p className="eyebrow">DASHBOARD {design.role.toUpperCase()}</p>
        <h1>{design.title}</h1>
        <p className="muted">{design.subtitle}</p>
        <p className="preview-notice">
          Pratinjau desain Figma · Data contoh · Belum terhubung ke login atau API.
        </p>

        <div className="metric-grid">
          <section className="metric">
            <p>Nota belum dibayar</p>
            <h2>{draftCount} draft</h2>
            <p className="small">Bisa dilanjutkan di kasir</p>
          </section>
          <section className="metric">
            <p>Transaksi selesai</p>
            <h2>{doneCount + 11} nota</h2>
            <p className="small">Sudah dibayar di toko</p>
          </section>
          <section className="metric">
            <p>Pembeli member</p>
            <h2>8 pelanggan</h2>
            <p className="small">Dari transaksi hari ini</p>
          </section>
        </div>

        <h2 className="workspace-heading">Akses cepat</h2>
        <div className="quick-actions" style={{ "--action-count": design.actions.length }}>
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

        <h2 className="workspace-heading">{design.tableTitle}</h2>
        <div className="dashboard-table">
          <table>
            <thead>
              <tr>
                {design.columns.map((col) => (
                  <th key={col} scope="col">{col}</th>
                ))}
                <th scope="col">Aksi</th>
              </tr>
            </thead>
            <tbody>
              {transactions.map((trx) => {
                const { subtotal, totalBayar } = computeTransactionTotals(trx);
                const nilai = trx.status === "Selesai" ? totalBayar : subtotal;
                return (
                  <tr key={trx.nomor_nota}>
                    <td><strong>{trx.nomor_nota}</strong></td>
                    <td>{trx.pembeli}</td>
                    <td><Status value={trx.status} /></td>
                    <td>{formatRupiah(nilai)}</td>
                    <td>{trx.created_by}</td>
                    <td>
                      <button
                        type="button"
                        className="button button-outline"
                        onClick={() => go(`/pratinjau/karyawan/transaksi/${trx.nomor_nota}`)}
                      >
                        {trx.status === "Draft" ? "Lanjutkan" : "Lihat detail"}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="dashboard-mobile-cards">
          {transactions.map((trx) => {
            const { subtotal, totalBayar } = computeTransactionTotals(trx);
            const nilai = trx.status === "Selesai" ? totalBayar : subtotal;
            return (
              <article key={trx.nomor_nota}>
                <h3>{trx.nomor_nota}</h3>
                <p>Pembeli: {trx.pembeli}</p>
                <p><Status value={trx.status} /></p>
                <p>Nilai nota: {formatRupiah(nilai)}</p>
                <p>Pembuat: {trx.created_by}</p>
                <button
                  type="button"
                  className="button button-outline"
                  onClick={() => go(`/pratinjau/karyawan/transaksi/${trx.nomor_nota}`)}
                >
                  {trx.status === "Draft" ? "Lanjutkan" : "Lihat detail"}
                </button>
              </article>
            );
          })}
        </div>
      </>
    );
  }

  return (
    <InternalLayout design={design} onAction={handleAction} activeNav={activeNav}>
      {content}
      <a className="button button-outline mobile-logout" href="#/internal/login/karyawan">
        Keluar
      </a>
      <footer className="workspace-footer">
        Kidz Station · Operasional toko · Data simulasi
      </footer>
    </InternalLayout>
  );
}