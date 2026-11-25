import { useState } from "react";
import "./OwnerAnalytics.css";

const rupiah = new Intl.NumberFormat("id-ID", {
  style: "currency",
  currency: "IDR",
  maximumFractionDigits: 0,
});

const catalog = {
  "DUM-KS-001": ["Gundam", "Model kit"],
  "DUM-KS-002": ["LEGO Classic", "Balok susun"],
  "DUM-KS-003": ["Winnie the Pooh", "Boneka"],
  "DUM-KS-004": ["NERF", "Mainan aksi"],
  "DUM-KS-005": ["Hot Wheels", "Kendaraan"],
};

// Data simulasi untuk periode yang sudah ada di halaman laporan.
// Setiap baris barang berisi [SKU, jumlah, harga satuan, potongan baris].
const receipts = [
  {
    date: "2026-10-23",
    store: "Denpasar",
    employee: "Rani",
    status: "selesai",
    promo: 0,
    points: 0,
    lines: [
      ["DUM-KS-003", 6, 200000, 0],
      ["DUM-KS-002", 14, 150000, 0],
    ],
  },
  {
    date: "2026-10-25",
    store: "Kuta",
    employee: "Bima",
    status: "selesai",
    promo: 100000,
    points: 0,
    lines: [
      ["DUM-KS-003", 4, 200000, 0],
      ["DUM-KS-005", 10, 150000, 0],
    ],
  },
  {
    date: "2026-10-29",
    store: "Denpasar",
    employee: "Rani",
    status: "selesai",
    promo: 20000,
    points: 10000,
    lines: [
      ["DUM-KS-004", 10, 130000, 20000],
      ["DUM-KS-001", 12, 200000, 0],
    ],
  },
  {
    date: "2026-10-29",
    store: "Kuta",
    employee: "Bima",
    status: "selesai",
    promo: 50000,
    points: 25000,
    lines: [
      ["DUM-KS-004", 7, 125000, 0],
      ["DUM-KS-001", 9, 200000, 0],
    ],
  },
];

function add(map, key, amount) {
  map.set(key, (map.get(key) ?? 0) + amount);
}

function summarize(notes) {
  const units = new Map();
  const daily = new Map();
  const categories = new Map();
  const employees = new Map();

  for (const note of notes) {
    let gross = 0;
    let net = -note.promo - note.points;

    for (const [sku, qty, price, discount] of note.lines) {
      const amount = qty * price;
      gross += amount;
      net += amount - discount;

      add(units, sku, qty);
      add(categories, catalog[sku][1], amount);
    }

    add(daily, note.date, net);

    // Hitung satu transaksi per nota meskipun ada beberapa barang.
    const employee = employees.get(note.employee) ?? { count: 0, gross: 0 };
    employee.count += 1;
    employee.gross += gross;
    employees.set(note.employee, employee);
  }

  function byValue(a, b) {
    return b[1] - a[1] || a[0].localeCompare(b[0]);
  }

  const rankedCategories = Array.from(categories).sort(byValue);

  return {
    products: Array.from(units).sort(byValue).slice(0, 5),
    daily: Array.from(daily).sort(([a], [b]) => a.localeCompare(b)),
    categories: rankedCategories.filter(
      (row) => row[1] === rankedCategories[0][1],
    ),
    employees: Array.from(employees).sort((a, b) => b[1].gross - a[1].gross),
  };
}

function ReportTable({
  title,
  headers,
  rows,
  empty,
  numericFrom,
  stock = false,
}) {
  const cardClass = stock
    ? "owner-analytics__card owner-analytics__card--stock"
    : "owner-analytics__card";

  return (
    <section className={cardClass}>
      <h3 className="owner-analytics__card-title">{title}</h3>

      {rows.length === 0 ? (
        <p className="owner-analytics__empty">{empty}</p>
      ) : (
        <div
          className="owner-analytics__scroll"
          role="region"
          aria-label={title}
          tabIndex={0}
        >
          <table aria-label={title}>
            <thead>
              <tr>
                {headers.map((header, index) => (
                  <th
                    key={header}
                    scope="col"
                    className={index >= numericFrom ? "is-numeric" : undefined}
                  >
                    {header}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row, index) => (
                <tr key={index}>
                  {row.map((cell, column) => (
                    <td
                      key={headers[column]}
                      className={
                        column >= numericFrom ? "is-numeric" : undefined
                      }
                    >
                      {cell}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

export default function OwnerAnalytics({ lokasi, inventory }) {
  const [day, setDay] = useState("");

  function matchesStore(store) {
    return lokasi === "Semua lokasi" || lokasi === store;
  }

  const completed = receipts.filter(
    (note) => note.status === "selesai" && matchesStore(note.store),
  );
  const days = [...new Set(completed.map((note) => note.date))].sort();
  const report = summarize(
    completed.filter((note) => !day || note.date === day),
  );
  const lowStock = inventory.filter(
    (row) =>
      matchesStore(row.lokasi) && row.total - row.reserved <= row.minimum,
  );
  const noSales = "Belum ada transaksi selesai untuk pilihan ini.";

  return (
    <section
      className="owner-analytics"
      aria-labelledby="owner-analytics-title"
    >
      <header className="owner-analytics__header">
        <div>
          <h2 id="owner-analytics-title">Laporan analitis</h2>
          <p>{lokasi} · Data simulasi</p>
        </div>

        <label className="owner-analytics__filter">
          <span>Hari penjualan</span>
          <select value={day} onChange={(event) => setDay(event.target.value)}>
            <option value="">Seluruh periode 23–29 Oktober 2026</option>
            {days.map((date) => (
              <option key={date} value={date}>
                {date}
              </option>
            ))}
          </select>
        </label>
      </header>

      <div className="owner-analytics__grid">
        <ReportTable
          title="Produk terlaris"
          headers={["SKU", "Produk", "Unit terjual"]}
          numericFrom={2}
          rows={report.products.map(([sku, qty]) => [
            sku,
            catalog[sku][0],
            qty,
          ])}
          empty={noSales}
        />

        <ReportTable
          title="Penjualan bersih per hari"
          headers={["Tanggal", "Penjualan bersih"]}
          numericFrom={1}
          rows={report.daily.map(([date, amount]) => [
            date,
            rupiah.format(amount),
          ])}
          empty={noSales}
        />

        <ReportTable
          title="Kategori dengan penjualan kotor tertinggi"
          headers={["Kategori", "Penjualan kotor"]}
          numericFrom={1}
          rows={report.categories.map(([name, amount]) => [
            name,
            rupiah.format(amount),
          ])}
          empty={noSales}
        />

        <ReportTable
          title="Transaksi dan penjualan per pegawai"
          headers={["Pegawai", "Nota selesai", "Penjualan kotor"]}
          numericFrom={1}
          rows={report.employees.map(([name, employee]) => [
            name,
            employee.count,
            rupiah.format(employee.gross),
          ])}
          empty={noSales}
        />

        <ReportTable
          title="Stok menipis saat ini"
          headers={["Lokasi", "SKU", "Produk", "Rak", "Siap jual", "Minimum"]}
          numericFrom={4}
          stock
          rows={lowStock.map((row) => [
            row.lokasi,
            row.sku,
            catalog[row.sku]?.[0] ?? row.label,
            row.rak,
            row.total - row.reserved,
            row.minimum,
          ])}
          empty="Tidak ada rak yang mencapai batas minimum di lokasi ini."
        />
      </div>
    </section>
  );
}
