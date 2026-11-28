import { useState } from "react";
import rx78Img from "../../../assets/images/hero/rx78.png";
import OwnerAnalytics from "./OwnerAnalytics.jsx";
import {
  formatAngkaSumbu,
  hitungSkalaSumbu,
  persenSkala,
} from "../../../components/charts/skalaSumbu.js";

function StatusBadge({ value }) {
  const tone =
    value === "Selesai" || value === "Aktif"
      ? "success"
      : value === "Dibatalkan"
        ? "danger"
        : "warning";
  return <span className={`status status-${tone}`}>{value}</span>;
}

/* 1. RINGKASAN USAHA (GRAFIK & LOKASI) */
// Data simulasi dalam juta rupiah. Diturunkan dari tinggi batang lama secara proporsional
// (dibulatkan 0,05 juta) sehingga totalnya sama dengan penjualan bersih Rp11.750.000.
const DAILY_SALES = [
  { day: "23", juta: 1.05 },
  { day: "24", juta: 1.8 },
  { day: "25", juta: 0.85 },
  { day: "26", juta: 2.1 },
  { day: "27", juta: 1.55 },
  { day: "28", juta: 2.6, peak: true },
  { day: "29", juta: 1.8 },
];

const SKALA_PENJUALAN_HARIAN = hitungSkalaSumbu(
  Math.max(...DAILY_SALES.map((item) => item.juta)),
);

const TOP_TOYS = [
  ["Hot Wheels", "24 unit"],
  ["Gundam", "18 unit"],
  ["LEGO Classic", "14 unit"],
  ["NERF", "10 unit"],
  ["Boneka", "6 unit"],
];

const STORE_LOCATIONS = [
  ["Denpasar", "Toko", "Aktif", "Kasir toko"],
  ["Kuta", "Toko", "Aktif", "Kasir toko"],
  ["Gudang utama", "Gudang", "Aktif", "Persediaan"],
];

export function OwnerSummaryView({ go }) {
  return (
    <div className="owner-section">
      <div className="owner-header-block">
        <div className="workspace-accent" />
        <p className="eyebrow">RINGKASAN USAHA</p>
        <h1>Lihat toko secara menyeluruh.</h1>
        <p className="muted">
          23–29 Oktober 2026 · Semua lokasi · Data simulasi
        </p>
      </div>

      <div className="metric-grid">
        <section className="metric">
          <p>Penjualan bersih</p>
          <h2>Rp11.750.000</h2>
          <p className="small">47 transaksi selesai</p>
        </section>
        <section className="metric">
          <p>Laba kotor</p>
          <h2>Rp3.525.000</h2>
          <p className="small">Penjualan bersih dikurangi HPP</p>
        </section>
        <section className="metric">
          <p>Unit terjual</p>
          <h2>72 produk</h2>
          <p className="small">Dari seluruh lokasi</p>
        </section>
      </div>

      <div className="owner-grid-chart">
        <section className="owner-card">
          <h3>Penjualan per hari</h3>
          <p className="small muted">Dalam juta rupiah</p>
          <div className="owner-barchart-frame" aria-label="Grafik penjualan harian">
            <div className="owner-y-axis" aria-hidden="true">
              {/* Penentu lebar kolom sumbu dari label terpanjang. */}
              <span className="owner-y-sizer">
                {formatAngkaSumbu(SKALA_PENJUALAN_HARIAN.batasAtas)}
              </span>
              {SKALA_PENJUALAN_HARIAN.ticks.map((tick) => (
                <span
                  key={tick}
                  className="owner-y-tick"
                  style={{
                    bottom: `${persenSkala(tick, SKALA_PENJUALAN_HARIAN.batasAtas)}%`,
                  }}
                >
                  {formatAngkaSumbu(tick)}
                </span>
              ))}
            </div>
            <div className="owner-barchart">
              {SKALA_PENJUALAN_HARIAN.ticks.map((tick) => (
                <span
                  key={tick}
                  aria-hidden="true"
                  className={`owner-grid-line ${tick === 0 ? "is-base" : ""}`}
                  style={{
                    bottom: `${persenSkala(tick, SKALA_PENJUALAN_HARIAN.batasAtas)}%`,
                  }}
                />
              ))}
              {DAILY_SALES.map((item) => (
                <div key={item.day} className="owner-bar-col">
                  <div
                    className={`owner-bar ${item.peak ? "is-peak" : ""}`}
                    style={{
                      height: `${persenSkala(item.juta, SKALA_PENJUALAN_HARIAN.batasAtas)}%`,
                    }}
                    title={`Tanggal ${item.day}: ${formatAngkaSumbu(item.juta)} juta rupiah`}
                  />
                </div>
              ))}
            </div>
            <div className="owner-x-axis">
              {DAILY_SALES.map((item) => (
                <span key={item.day} className="owner-bar-label">
                  {item.day}
                </span>
              ))}
            </div>
          </div>
        </section>

        <section className="owner-card">
          <h3>Mainan terlaris</h3>
          <ul className="owner-rank-list">
            {TOP_TOYS.map(([name, qty]) => (
              <li key={name}>
                <span>{name}</span>
                <strong>{qty}</strong>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <div className="dashboard-table">
        <table>
          <thead>
            <tr>
              <th>Lokasi</th>
              <th>Jenis</th>
              <th>Status</th>
              <th>Layanan</th>
            </tr>
          </thead>
          <tbody>
            {STORE_LOCATIONS.map((row) => (
              <tr key={row[0]}>
                <td>
                  <strong>{row[0]}</strong>
                </td>
                <td>{row[1]}</td>
                <td>{row[2]}</td>
                <td>{row[3]}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="dashboard-mobile-cards">
        {STORE_LOCATIONS.map((row) => (
          <article key={row[0]}>
            <h3>{row[0]}</h3>
            <p>Jenis: {row[1]}</p>
            <p>Status: {row[2]}</p>
            <p>Layanan: {row[3]}</p>
          </article>
        ))}
      </div>

      <div className="owner-actions-row">
        <button
          type="button"
          className="button"
          onClick={() => go("/internal/owner/laporan")}
        >
          Lihat laporan penjualan
        </button>
        <button
          type="button"
          className="button button-outline"
          onClick={() => go("/internal/owner/transaksi")}
        >
          Lihat transaksi
        </button>
      </div>
    </div>
  );
}

/* 2. DAFTAR TRANSAKSI */
const TRANSACTIONS = [
  ["TRX-DEMO-001", "Denpasar", "Selesai", "Rp250.000", "Rani", true],
  ["TRX-DEMO-002", "Denpasar", "Draft", "Rp350.000", "Sari", false],
  ["TRX-KTA-014", "Kuta", "Selesai", "Rp450.000", "Ayu", false],
  ["TRX-KTA-013", "Kuta", "Dibatalkan", "—", "Ayu", false],
];

export function OwnerTransactionsView({ go }) {
  return (
    <div className="owner-section">
      <div className="owner-header-block">
        <div className="workspace-accent" />
        <p className="eyebrow">TRANSAKSI TOKO</p>
        <h1>Daftar transaksi</h1>
        <p className="muted">
          Seluruh toko · Tampilan baca saja untuk penelusuran nota
        </p>
      </div>

      <div className="owner-callout">
        <strong>Contoh transaksi</strong>
        Daftar ini menampilkan contoh status selesai, draft, dan dibatalkan.
        Draft belum dihitung sebagai penjualan.
      </div>

      <h2 className="workspace-heading">Nota lintas toko</h2>

      <div className="dashboard-table">
        <table>
          <thead>
            <tr>
              <th>Nomor nota</th>
              <th>Toko</th>
              <th>Status</th>
              <th>Nilai nota</th>
              <th>Petugas</th>
              <th>Aksi</th>
            </tr>
          </thead>
          <tbody>
            {TRANSACTIONS.map(
              ([id, toko, status, nilai, petugas, hasDetail]) => (
                <tr key={id}>
                  <td>
                    <strong>{id}</strong>
                  </td>
                  <td>{toko}</td>
                  <td>
                    <StatusBadge value={status} />
                  </td>
                  <td>{nilai}</td>
                  <td>{petugas}</td>
                  <td>
                    {hasDetail ? (
                      <button
                        type="button"
                        className="button button-outline"
                        onClick={() => go(`/internal/owner/transaksi/${id}`)}
                      >
                        Lihat detail
                      </button>
                    ) : (
                      "—"
                    )}
                  </td>
                </tr>
              ),
            )}
          </tbody>
        </table>
      </div>

      <div className="dashboard-mobile-cards">
        {TRANSACTIONS.map(([id, toko, status, nilai, petugas, hasDetail]) => (
          <article key={id}>
            <h3>{id}</h3>
            <p>Toko: {toko}</p>
            <p>
              <StatusBadge value={status} />
            </p>
            <p>Nilai nota: {nilai}</p>
            <p>Petugas: {petugas}</p>
            {hasDetail && (
              <button
                type="button"
                className="button button-outline"
                onClick={() => go(`/internal/owner/transaksi/${id}`)}
              >
                Lihat detail
              </button>
            )}
          </article>
        ))}
      </div>

      <div className="owner-actions-row">
        <button
          type="button"
          className="button button-outline"
          onClick={() => go("/internal/owner")}
        >
          Kembali ke dashboard
        </button>
      </div>
    </div>
  );
}

/* 3. DETAIL NOTA (BACA SAJA) */
const RECEIPT_ITEMS = [
  ["Gundam RX-78-2", "A01", "1 unit", "Rp200.000", "Rp200.000"],
  ["Hot Wheels", "C01", "1 unit", "Rp50.000", "Rp50.000"],
];

export function OwnerTransactionDetailView({ go }) {
  return (
    <div className="owner-section">
      <div className="owner-header-block">
        <div className="workspace-accent" />
        <p className="eyebrow">DETAIL NOTA</p>
        <h1>TRX-DEMO-001</h1>
        <p className="muted">Kidz Station Denpasar · 30 Oktober 2026</p>
        <div className="owner-badge-row">
          <StatusBadge value="Selesai" />
        </div>
      </div>

      <div className="owner-callout">
        <strong>Nota sudah dibayar</strong>
        Budi · Member MB-031 · Tunai · Total dibayar Rp250.000. Rincian nota
        hanya bisa dilihat.
      </div>

      <h2 className="workspace-heading">Barang dalam nota</h2>

      <div className="dashboard-table">
        <table>
          <thead>
            <tr>
              <th>Produk</th>
              <th>Rak</th>
              <th>Jumlah</th>
              <th>Harga satuan</th>
              <th>Subtotal</th>
              <th>Aksi</th>
            </tr>
          </thead>
          <tbody>
            {RECEIPT_ITEMS.map((row) => (
              <tr key={row[0]}>
                <td>
                  <strong>{row[0]}</strong>
                </td>
                <td>{row[1]}</td>
                <td>{row[2]}</td>
                <td>{row[3]}</td>
                <td>{row[4]}</td>
                <td>—</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="dashboard-mobile-cards">
        {RECEIPT_ITEMS.map((row) => (
          <article key={row[0]}>
            <h3>{row[0]}</h3>
            <p>Rak: {row[1]}</p>
            <p>Jumlah: {row[2]}</p>
            <p>Harga satuan: {row[3]}</p>
            <p>Subtotal: {row[4]}</p>
          </article>
        ))}
      </div>

      <div className="owner-callout">
        <strong>Ringkasan pembayaran</strong>
        Subtotal Rp250.000 · Promo Rp0 · Potongan poin Rp0 · Total Rp250.000.
      </div>

      <div className="owner-callout">
        <strong>Pencatatan nota</strong>
        Dibuat oleh Rani, 10.15 · Pembaruan terakhir oleh Rani, 10.18.
      </div>

      <div className="owner-actions-row">
        <button
          type="button"
          className="button button-outline"
          onClick={() => go("/internal/owner/transaksi")}
        >
          Kembali ke daftar nota
        </button>
      </div>
    </div>
  );
}

/* 4. PENJUALAN & LABA KOTOR */
const REPORT_BY_LOCATION = {
  "Semua lokasi": {
    bersih: "Rp11.750.000",
    hpp: "Rp8.225.000",
    laba: "Rp3.525.000",
    ages: [
      ["3–5 tahun", 10],
      ["6–8 tahun", 24],
      ["9–13 tahun", 17],
      ["14+ tahun", 21],
    ],
  },
  Denpasar: {
    bersih: "Rp6.950.000",
    hpp: "Rp4.865.000",
    laba: "Rp2.085.000",
    ages: [
      ["3–5 tahun", 6],
      ["6–8 tahun", 14],
      ["9–13 tahun", 10],
      ["14+ tahun", 12],
    ],
  },
  Kuta: {
    bersih: "Rp4.800.000",
    hpp: "Rp3.360.000",
    laba: "Rp1.440.000",
    ages: [
      ["3–5 tahun", 4],
      ["6–8 tahun", 10],
      ["9–13 tahun", 7],
      ["14+ tahun", 9],
    ],
  },
};

export function OwnerSalesReportView({ go }) {
  const [lokasi, setLokasi] = useState("Semua lokasi");
  const current = REPORT_BY_LOCATION[lokasi];

  return (
    <div className="owner-section">
      <div className="owner-header-block">
        <div className="workspace-accent" />
        <p className="eyebrow">LAPORAN USAHA</p>
        <h1>Angka penjualan yang bisa ditelusuri.</h1>
        <p className="muted">
          Laporan hanya menghitung transaksi yang berstatus selesai.
        </p>
      </div>

      <div className="owner-grid-2">
        <div className="owner-field">
          <label htmlFor="report-period">Periode</label>
          <input
            id="report-period"
            type="text"
            value="23–29 Oktober 2026"
            readOnly
          />
        </div>
        <div className="owner-field">
          <label htmlFor="report-location">Lokasi</label>
          <select
            id="report-location"
            value={lokasi}
            onChange={(e) => setLokasi(e.target.value)}
          >
            <option value="Semua lokasi">Semua lokasi</option>
            <option value="Denpasar">Denpasar</option>
            <option value="Kuta">Kuta</option>
          </select>
        </div>
      </div>

      <div className="dashboard-table">
        <table>
          <thead>
            <tr>
              <th>Periode</th>
              <th>Penjualan bersih</th>
              <th>HPP</th>
              <th>Laba kotor</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>23–29 Okt 2026</td>
              <td>
                <strong>{current.bersih}</strong>
              </td>
              <td>{current.hpp}</td>
              <td>
                <strong>{current.laba}</strong>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <div className="dashboard-mobile-cards">
        <article>
          <h3>23–29 Okt 2026 ({lokasi})</h3>
          <p>Penjualan bersih: {current.bersih}</p>
          <p>HPP: {current.hpp}</p>
          <p>Laba kotor: {current.laba}</p>
        </article>
      </div>

      <div className="owner-callout owner-callout-warn">
        <strong>Laba kotor belum berarti laba bersih</strong>
        Angka ini belum mengurangi gaji, sewa, listrik, dan biaya operasional
        lainnya.
      </div>

      <OwnerAnalytics key={lokasi} lokasi={lokasi} inventory={INVENTORY_ROWS} />

      <h2 className="workspace-heading">Pembelian berdasarkan usia pengguna</h2>

      <div className="dashboard-table">
        <table>
          <thead>
            <tr>
              <th>Usia pengguna</th>
              <th>Unit terjual</th>
            </tr>
          </thead>
          <tbody>
            {current.ages.map(([age, unit]) => (
              <tr key={age}>
                <td>{age}</td>
                <td>{unit}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="dashboard-mobile-cards">
        {current.ages.map(([age, unit]) => (
          <article key={age}>
            <h3>{age}</h3>
            <p>Unit terjual: {unit}</p>
          </article>
        ))}
      </div>

      <div className="owner-actions-row">
        <button
          type="button"
          className="button button-outline"
          onClick={() => go("/internal/owner/transaksi")}
        >
          Buka daftar transaksi
        </button>
      </div>
    </div>
  );
}

/* 5. PERSEDIAAN SEMUA LOKASI */
const INVENTORY_ROWS = [
  {
    lokasi: "Denpasar",
    label: "Denpasar · Gundam",
    rak: "A01",
    total: 10,
    reserved: 2,
    ready: 8,
  },
  {
    lokasi: "Denpasar",
    label: "Denpasar · Gundam",
    rak: "A02",
    total: 2,
    reserved: 1,
    ready: 1,
  },
  {
    lokasi: "Kuta",
    label: "Kuta · Gundam",
    rak: "B02",
    total: 4,
    reserved: 1,
    ready: 3,
  },
  {
    lokasi: "Denpasar",
    label: "Denpasar · LEGO",
    rak: "D01",
    total: 0,
    reserved: 0,
    ready: 0,
  },
  {
    lokasi: "Kuta",
    label: "Kuta · LEGO",
    rak: "D02",
    total: 5,
    reserved: 0,
    ready: 5,
  },
  {
    lokasi: "Gudang utama",
    label: "Gudang utama · Gundam",
    rak: "G01",
    total: 18,
    reserved: 0,
    ready: 18,
  },
];

export function OwnerInventoryView() {
  const [filter, setFilter] = useState("Semua toko dan gudang");
  const visibleRows =
    filter === "Semua toko dan gudang"
      ? INVENTORY_ROWS.slice(0, 5)
      : INVENTORY_ROWS.filter((r) => r.lokasi === filter);

  return (
    <div className="owner-section">
      <div className="owner-header-block">
        <div className="workspace-accent" />
        <p className="eyebrow">PERSEDIAAN SELURUH LOKASI</p>
        <h1>Toko dan gudang dalam satu tampilan.</h1>
        <p className="muted">
          Bandingkan stok total, disisihkan, dan siap jual per lokasi.
        </p>
      </div>

      <div className="owner-toolbar">
        <div className="owner-field" style={{ maxWidth: "360px" }}>
          <label htmlFor="inv-location">Lokasi</label>
          <select
            id="inv-location"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
          >
            <option value="Semua toko dan gudang">Semua toko dan gudang</option>
            <option value="Denpasar">Denpasar</option>
            <option value="Kuta">Kuta</option>
            <option value="Gudang utama">Gudang utama</option>
          </select>
        </div>
      </div>

      <div className="dashboard-table">
        <table>
          <thead>
            <tr>
              <th>Lokasi / produk</th>
              <th>Rak</th>
              <th>Total</th>
              <th>Disisihkan</th>
              <th>Siap jual</th>
            </tr>
          </thead>
          <tbody>
            {visibleRows.map((row) => (
              <tr key={`${row.label}-${row.rak}`}>
                <td>
                  <strong>{row.label}</strong>
                </td>
                <td>{row.rak}</td>
                <td>{row.total}</td>
                <td>{row.reserved}</td>
                <td>{row.ready}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="dashboard-mobile-cards">
        {visibleRows.map((row) => (
          <article key={`${row.label}-${row.rak}`}>
            <h3>{row.label}</h3>
            <p>Rak: {row.rak}</p>
            <p>Total: {row.total}</p>
            <p>Disisihkan: {row.reserved}</p>
            <p>Siap jual: {row.ready}</p>
          </article>
        ))}
      </div>

      <div className="owner-callout">
        <strong>Katalog hanya menampilkan stok toko aktif</strong>
        Persediaan gudang dicatat terpisah dan tidak dihitung sebagai stok siap
        jual toko.
      </div>
    </div>
  );
}

/* 6. PRODUK & RENTANG USIA */
const PRODUCTS = [
  ["RG RX-78-2 Gundam", "DUM-KS-001", "15 tahun ke atas", "Aktif"],
  ["LEGO Classic", "DUM-KS-002", "4 tahun ke atas", "Aktif"],
  ["Winnie the Pooh", "DUM-KS-003", "3 tahun ke atas", "Aktif"],
  ["NERF Spirit Blades", "DUM-KS-004", "8 tahun ke atas", "Aktif"],
];

export function OwnerProductsView({ go }) {
  const [query, setQuery] = useState("");
  const filtered = PRODUCTS.filter(
    ([name, sku]) =>
      name.toLowerCase().includes(query.toLowerCase()) ||
      sku.toLowerCase().includes(query.toLowerCase()),
  );

  return (
    <div className="owner-section">
      <div className="owner-header-block">
        <div className="workspace-accent" />
        <p className="eyebrow">KELOLA PRODUK</p>
        <h1>Katalog yang rapi dimulai dari datanya.</h1>
        <p className="muted">
          Kategori, merek, harga, status, dan rentang usia disimpan pada data
          produk.
        </p>
      </div>

      <div className="owner-toolbar">
        <div className="owner-field">
          <label htmlFor="search-product">Cari produk</label>
          <input
            id="search-product"
            type="search"
            placeholder="Nama mainan atau SKU"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
        <button
          type="button"
          className="button"
          onClick={() => go("/internal/owner/produk/tambah")}
        >
          Tambah produk
        </button>
      </div>

      <div className="dashboard-table">
        <table>
          <thead>
            <tr>
              <th>Produk</th>
              <th>SKU</th>
              <th>Rentang usia</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map(([name, sku, age, status]) => (
              <tr key={sku}>
                <td>
                  <strong>{name}</strong>
                </td>
                <td>{sku}</td>
                <td>{age}</td>
                <td>{status}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="dashboard-mobile-cards">
        {filtered.map(([name, sku, age, status]) => (
          <article key={sku}>
            <h3>{name}</h3>
            <p>SKU: {sku}</p>
            <p>Rentang usia: {age}</p>
            <p>Status: {status}</p>
          </article>
        ))}
      </div>

      <div className="owner-actions-row">
        <button
          type="button"
          className="button"
          onClick={() => go("/internal/owner/produk/ubah")}
        >
          Ubah Gundam
        </button>
      </div>

      <div className="owner-callout">
        <strong>Mengubah harga produk</strong>
        Harga baru berlaku untuk transaksi berikutnya. Harga pada nota yang
        sudah selesai tetap mengikuti catatan transaksi.
      </div>
    </div>
  );
}

/* 7. FORMULIR PRODUK */
export function OwnerProductFormView({ go, isCreate }) {
  const [form, setForm] = useState(
    isCreate
      ? {
          nama: "",
          sku: "",
          merek: "",
          kategori: "",
          target: "Uniseks",
          harga: "",
          status: "Aktif",
          usia: "",
        }
      : {
          nama: "RG 1/144 RX-78-2 Gundam Ver. 2.0",
          sku: "DUM-KS-001",
          merek: "BANDAI",
          kategori: "Model kit",
          target: "Uniseks",
          harga: "Rp200.000",
          status: "Aktif",
          usia: "15 tahun ke atas",
        },
  );
  const [previewUrl, setPreviewUrl] = useState(isCreate ? "" : rx78Img);
  const [savedNotice, setSavedNotice] = useState(false);

  const updateField = (key) => (e) => {
    setSavedNotice(false);
    setForm((prev) => ({ ...prev, [key]: e.target.value }));
  };

  const handlePhotoChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPreviewUrl(URL.createObjectURL(file));
  };

  return (
    <div className="owner-section">
      <div className="owner-header-block">
        <div className="workspace-accent" />
        <p className="eyebrow">DATA PRODUK</p>
        <h1>Lengkapi informasi mainan.</h1>
        <p className="muted">
          {isCreate
            ? "Tambahkan data mainan baru pada pratinjau katalog."
            : "Contoh perubahan data RG RX-78-2 Gundam."}
        </p>
      </div>

      <form
        className="owner-card"
        onSubmit={(e) => {
          e.preventDefault();
          setSavedNotice(true);
        }}
      >
        <div className="owner-form-grid">
          <div className="owner-field owner-form-full">
            <label htmlFor="prod-name">Nama produk</label>
            <input
              id="prod-name"
              value={form.nama}
              onChange={updateField("nama")}
              placeholder="Contoh: RG 1/144 RX-78-2 Gundam Ver. 2.0"
            />
          </div>

          <div className="owner-field">
            <label htmlFor="prod-sku">SKU</label>
            <input
              id="prod-sku"
              value={form.sku}
              onChange={updateField("sku")}
              placeholder="DUM-KS-005"
            />
          </div>

          <div className="owner-field">
            <label htmlFor="prod-brand">Merek</label>
            <input
              id="prod-brand"
              value={form.merek}
              onChange={updateField("merek")}
              placeholder="BANDAI"
            />
          </div>

          <div className="owner-field">
            <label htmlFor="prod-cat">Kategori</label>
            <input
              id="prod-cat"
              value={form.kategori}
              onChange={updateField("kategori")}
              placeholder="Model kit"
            />
          </div>

          <div className="owner-field">
            <label htmlFor="prod-target">Target produk</label>
            <select
              id="prod-target"
              value={form.target}
              onChange={updateField("target")}
            >
              <option value="Uniseks">Uniseks</option>
              <option value="Anak laki-laki">Anak laki-laki</option>
              <option value="Anak perempuan">Anak perempuan</option>
            </select>
          </div>

          <div className="owner-field">
            <label htmlFor="prod-price">Harga jual</label>
            <input
              id="prod-price"
              value={form.harga}
              onChange={updateField("harga")}
              placeholder="Rp200.000"
            />
          </div>

          <div className="owner-field">
            <label htmlFor="prod-status">Status produk</label>
            <select
              id="prod-status"
              value={form.status}
              onChange={updateField("status")}
            >
              <option value="Aktif">Aktif</option>
              <option value="Nonaktif">Nonaktif</option>
            </select>
          </div>

          <div className="owner-field owner-form-full">
            <label htmlFor="prod-age">Rentang usia</label>
            <input
              id="prod-age"
              value={form.usia}
              onChange={updateField("usia")}
              placeholder="15 tahun ke atas"
            />
          </div>

          <div className="owner-callout owner-form-full">
            <strong>Rentang usia memakai angka</strong>
            Usia awal: 15. Usia akhir: tidak dibatasi. Batas akhir NULL berarti
            tidak ada usia maksimum pada simulasi.
          </div>

          <div className="owner-upload-box owner-form-full">
            <div className="owner-upload-preview">
              {previewUrl ? (
                <img src={previewUrl} alt="Preview foto produk" />
              ) : (
                <span>Preview foto produk</span>
              )}
            </div>
            <div>
              <strong>Foto produk untuk katalog</strong>
              <p className="small muted">
                Foto ditampilkan pada kartu katalog dan halaman produk.
              </p>
              <label
                className="button button-outline"
                style={{ display: "inline-block", cursor: "pointer" }}
              >
                Pilih foto produk
                <input
                  type="file"
                  accept="image/*"
                  onChange={handlePhotoChange}
                  hidden
                />
              </label>
            </div>
          </div>
        </div>

        {savedNotice && (
          <div
            className="owner-callout owner-callout-success"
            style={{ marginTop: "16px" }}
          >
            <strong>Simulasi tersimpan</strong>
            Perubahan hanya berlaku pada pratinjau lokal dan belum dikirim ke
            API backend.
          </div>
        )}

        <div className="owner-actions-row" style={{ marginTop: "20px" }}>
          <button type="submit" className="button">
            Simpan produk
          </button>
          <button
            type="button"
            className="button button-outline"
            onClick={() => go("/internal/owner/produk")}
          >
            Batal
          </button>
        </div>
      </form>
    </div>
  );
}

/* 8. PENGGUNA INTERNAL & AKSES */
const INTERNAL_USERS = [
  ["Adelio", "Owner", "Semua lokasi", "Aktif"],
  ["Rani", "Karyawan", "Denpasar", "Aktif"],
  ["Bima", "Staff", "Denpasar", "Aktif"],
];

const ACCESS_MATRIX = [
  ["Katalog & stok toko", "Ya", "Ya", "Ya", "Ya"],
  ["Riwayat transaksi per toko", "—", "Ya", "—", "—"],
  ["Buat dan selesaikan nota", "—", "Ya", "—", "Ya"],
  ["Perbarui persediaan", "—", "—", "Lokasi sendiri", "Semua lokasi"],
  ["HPP & laba kotor", "—", "—", "—", "Ya"],
];

export function OwnerAccessView() {
  return (
    <div className="owner-section">
      <div className="owner-header-block">
        <div className="workspace-accent" />
        <p className="eyebrow">PENGGUNA INTERNAL & AKSES</p>
        <h1>Setiap akun punya ruang kerjanya.</h1>
        <p className="muted">
          Peran ditetapkan oleh pengelola akun, bukan dipilih saat login.
        </p>
      </div>

      <div className="dashboard-table">
        <table>
          <thead>
            <tr>
              <th>Nama</th>
              <th>Peran</th>
              <th>Lokasi</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {INTERNAL_USERS.map((row) => (
              <tr key={row[0]}>
                <td>
                  <strong>{row[0]}</strong>
                </td>
                <td>{row[1]}</td>
                <td>{row[2]}</td>
                <td>{row[3]}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="dashboard-mobile-cards">
        {INTERNAL_USERS.map((row) => (
          <article key={row[0]}>
            <h3>{row[0]}</h3>
            <p>Peran: {row[1]}</p>
            <p>Lokasi: {row[2]}</p>
            <p>Status: {row[3]}</p>
          </article>
        ))}
      </div>

      <div className="dashboard-table">
        <table>
          <thead>
            <tr>
              <th>Fitur</th>
              <th>Publik</th>
              <th>Karyawan</th>
              <th>Staff</th>
              <th>Owner</th>
            </tr>
          </thead>
          <tbody>
            {ACCESS_MATRIX.map((row) => (
              <tr key={row[0]}>
                <td>
                  <strong>{row[0]}</strong>
                </td>
                <td>{row[1]}</td>
                <td>{row[2]}</td>
                <td>{row[3]}</td>
                <td>{row[4]}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="dashboard-mobile-cards">
        {ACCESS_MATRIX.map((row) => (
          <article key={row[0]}>
            <h3>{row[0]}</h3>
            <p>Publik: {row[1]}</p>
            <p>Karyawan: {row[2]}</p>
            <p>Staff: {row[3]}</p>
            <p>Owner: {row[4]}</p>
          </article>
        ))}
      </div>
    </div>
  );
}
