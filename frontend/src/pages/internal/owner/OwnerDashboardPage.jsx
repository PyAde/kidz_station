import { useCallback, useEffect, useMemo, useState } from "react";
import InternalLayout from "../../../layouts/InternalLayout.jsx";
import { useAuth } from "../../../context/AuthContext.jsx";
import {
  ambilDaftarPersediaan,
  ambilDaftarProduk,
  ambilLokasiPublik,
  ambilRentangUsia,
  hapusProduk,
  tambahPersediaan,
  tambahProduk,
  ubahPersediaan,
  ubahProduk,
} from "../../../services/inventoryService.js";
import { ambilSemuaLaporanOwner } from "../../../services/reportService.js";
import {
  formatRupiah,
  OwnerAccessView,
  OwnerInventoryView,
  OwnerProductFormView,
  OwnerProductsView,
  OwnerSalesReportView,
  OwnerSummaryView,
  OwnerTransactionDetailView,
  OwnerTransactionsView,
} from "./OwnerViews.jsx";

const OWNER_DESIGN = {
  role: "Owner",
  scope: "Semua lokasi",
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

const NAV_TO_PATH = {
  Dashboard: "/internal/owner",
  "Ringkasan usaha": "/internal/owner/ringkasan",
  Transaksi: "/internal/owner/transaksi",
  "Laporan penjualan": "/internal/owner/laporan",
  Persediaan: "/internal/owner/persediaan",
  Produk: "/internal/owner/produk",
  "Akun & akses": "/internal/owner/akses",
};

function go(targetPath) {
  window.location.hash = `#${targetPath}`;
}

function getActiveNav(path) {
  if (path.startsWith("/internal/owner/transaksi")) return "Transaksi";
  if (path === "/internal/owner/laporan") return "Laporan penjualan";
  if (path === "/internal/owner/persediaan") return "Persediaan";
  if (path.startsWith("/internal/owner/produk")) return "Produk";
  if (path === "/internal/owner/akses") return "Akun & akses";
  if (path === "/internal/owner/ringkasan") return "Ringkasan usaha";
  return "Dashboard";
}

export default function OwnerDashboardPage({ path = "/internal/owner" }) {
  const { sesi, keluar } = useAuth();
  const pengguna = sesi?.pengguna;

  const [laporan, setLaporan] = useState(null);
  const [products, setProducts] = useState([]);
  const [inventory, setInventory] = useState([]);
  const [ageRanges, setAgeRanges] = useState([]);
  const [publicLocations, setPublicLocations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  function keluarDariPortal(event) {
    event.preventDefault();
    keluar();
  }

  const muatData = useCallback(async (signal) => {
    setLoading(true);
    setLoadError("");
    try {
      const [laporanData, produkList, persediaanList, rentangList, lokasiList] =
        await Promise.all([
          ambilSemuaLaporanOwner({ signal }),
          ambilDaftarProduk({ signal }),
          ambilDaftarPersediaan({ signal }),
          ambilRentangUsia({ signal }),
          ambilLokasiPublik({ signal }).catch(() => []),
        ]);

      setLaporan(laporanData);
      setProducts(produkList);
      setInventory(persediaanList);
      setAgeRanges(rentangList);
      setPublicLocations(lokasiList);
    } catch (error) {
      if (error.name === "AbortError") return;
      setLoadError(error.message || "Gagal memuat data portal Owner.");
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    muatData(controller.signal);
    return () => controller.abort();
  }, [muatData]);

  // Gabungkan toko aktif dari /api/publik/lokasi dengan lokasi lain (mis. gudang)
  // yang muncul pada data persediaan lintas lokasi.
  const locations = useMemo(() => {
    const map = new Map();
    publicLocations.forEach((loc) => {
      map.set(loc.id_lokasi, {
        ...loc,
        jenis_lokasi: "Toko",
      });
    });
    inventory.forEach((row) => {
      if (!map.has(row.id_lokasi)) {
        const isGudang = String(row.kode_lokasi || "")
          .toUpperCase()
          .startsWith("GD");
        map.set(row.id_lokasi, {
          id_lokasi: row.id_lokasi,
          kode_lokasi: row.kode_lokasi,
          nama_lokasi: isGudang
            ? `Gudang ${row.kode_lokasi}`
            : `Lokasi ${row.kode_lokasi}`,
          jenis_lokasi: isGudang ? "Gudang" : "Toko",
          alamat_lokasi: "",
        });
      }
    });
    return Array.from(map.values()).sort((a, b) => a.id_lokasi - b.id_lokasi);
  }, [publicLocations, inventory]);

  const namaLokasiById = useCallback(
    (idLokasi, fallbackKode) => {
      const found = locations.find((loc) => loc.id_lokasi === idLokasi);
      if (found) return found.nama_lokasi;
      if (fallbackKode) return fallbackKode;
      return `Lokasi #${idLokasi}`;
    },
    [locations],
  );

  function handleAction(name) {
    const next = NAV_TO_PATH[name];
    if (next) go(next);
  }

  async function handleSaveProduct(draft) {
    const saved = draft.id_produk
      ? await ubahProduk(draft.id_produk, draft)
      : await tambahProduk(draft);

    setProducts((current) =>
      draft.id_produk
        ? current.map((entry) =>
            entry.id_produk === saved.id_produk ? saved : entry,
          )
        : [saved, ...current],
    );

    if (draft.id_produk) {
      setInventory((current) =>
        current.map((row) =>
          row.id_produk === saved.id_produk
            ? { ...row, nama_produk: saved.nama_produk }
            : row,
        ),
      );
    }

    return saved;
  }

  async function handleDeleteProduct(idProduk) {
    await hapusProduk(idProduk);
    setProducts((current) =>
      current.filter((entry) => entry.id_produk !== idProduk),
    );
  }

  async function handleCreateStock(payload) {
    const created = await tambahPersediaan(payload);
    setInventory((current) => [...current, created]);
    return created;
  }

  async function handleUpdateStock(idPersediaan, payload) {
    const updated = await ubahPersediaan(idPersediaan, payload);
    setInventory((current) =>
      current.map((row) =>
        row.id_persediaan === updated.id_persediaan ? updated : row,
      ),
    );
    return updated;
  }

  const totalBersih = (laporan?.penjualan ?? []).reduce(
    (sum, item) => sum + Number(item.penjualan_bersih || 0),
    0,
  );
  const totalTransaksi = (laporan?.penjualan ?? []).reduce(
    (sum, item) => sum + Number(item.jumlah_transaksi || 0),
    0,
  );
  const stokMenipis = laporan?.stokMenipis ?? [];
  const produkDijual = products.filter(
    (p) => p.status_produk === "Dijual",
  ).length;

  const activeNav = getActiveNav(path);
  let content;

  if (loading && !laporan) {
    content = (
      <section className="owner-section">
        <p className="muted">Memuat data portal Owner dari server...</p>
      </section>
    );
  } else if (loadError && !laporan) {
    content = (
      <section className="owner-section">
        <div className="owner-callout staff-callout-danger" role="alert">
          <strong>Gagal memuat data</strong>
          {loadError}
        </div>
        <div className="owner-actions-row">
          <button type="button" className="button" onClick={() => muatData()}>
            Coba lagi
          </button>
        </div>
      </section>
    );
  } else if (path === "/internal/owner/ringkasan") {
    content = (
      <OwnerSummaryView laporan={laporan} locations={locations} go={go} />
    );
  } else if (path === "/internal/owner/transaksi") {
    content = (
      <OwnerTransactionsView laporan={laporan} locations={locations} go={go} />
    );
  } else if (path.startsWith("/internal/owner/transaksi/")) {
    const idTransaksi = path.slice("/internal/owner/transaksi/".length);
    content = (
      <OwnerTransactionDetailView
        idTransaksi={idTransaksi}
        namaLokasiById={namaLokasiById}
        go={go}
      />
    );
  } else if (path === "/internal/owner/laporan") {
    content = (
      <OwnerSalesReportView
        initialLaporan={laporan}
        locations={locations}
        namaLokasiById={namaLokasiById}
        go={go}
      />
    );
  } else if (path === "/internal/owner/persediaan") {
    content = (
      <OwnerInventoryView
        inventory={inventory}
        products={products}
        locations={locations}
        namaLokasiById={namaLokasiById}
        onCreateStock={handleCreateStock}
        onUpdateStock={handleUpdateStock}
      />
    );
  } else if (path === "/internal/owner/produk") {
    content = (
      <OwnerProductsView
        products={products}
        onDeleteProduct={handleDeleteProduct}
        go={go}
      />
    );
  } else if (path === "/internal/owner/produk/tambah") {
    content = (
      <OwnerProductFormView
        key="create"
        isCreate
        ageRanges={ageRanges}
        onSaveProduct={handleSaveProduct}
        go={go}
      />
    );
  } else if (path.startsWith("/internal/owner/produk/ubah")) {
    const idRaw = path.startsWith("/internal/owner/produk/ubah/")
      ? path.slice("/internal/owner/produk/ubah/".length)
      : "";
    // Tanpa fallback ke produk lain: ID yang tidak ada harus menampilkan
    // "Produk tidak ditemukan", bukan membuka (dan menyimpan) produk yang salah.
    const targetProduct = products.find((p) => String(p.id_produk) === idRaw);
    content = (
      <OwnerProductFormView
        key={targetProduct?.id_produk ?? "edit-missing"}
        product={targetProduct}
        isCreate={false}
        ageRanges={ageRanges}
        onSaveProduct={handleSaveProduct}
        go={go}
      />
    );
  } else if (path === "/internal/owner/akses") {
    content = <OwnerAccessView pengguna={pengguna} />;
  } else {
    content = (
      <div className="owner-section">
        <div className="owner-header-block">
          <div className="workspace-accent" />
          <p className="eyebrow">DASHBOARD OWNER</p>
          <h1>Selamat datang, {pengguna?.nama_lengkap || "Owner"}</h1>
          <p className="muted">
            Ringkasan penjualan, persediaan lintas lokasi, dan produk aktif Kidz
            Station.
          </p>
        </div>

        <div className="metric-grid">
          <section className="metric">
            <p>Penjualan bersih</p>
            <h2>{formatRupiah(totalBersih)}</h2>
            <p className="small">{totalTransaksi} transaksi selesai</p>
          </section>
          <section className="metric">
            <p>Stok perlu ditinjau</p>
            <h2>{stokMenipis.length} posisi rak</h2>
            <p className="small">Stok siap jual ≤ batas minimum</p>
          </section>
          <section className="metric">
            <p>Produk dijual</p>
            <h2>{produkDijual} produk</h2>
            <p className="small">Dari {products.length} total master produk</p>
          </section>
        </div>

        <h2 className="workspace-heading">Akses cepat</h2>
        <div className="quick-actions" style={{ "--action-count": 3 }}>
          <section>
            <h3>Laporan penjualan</h3>
            <p>Lihat lima laporan analitis dengan filter tanggal dan lokasi.</p>
            <button
              type="button"
              className="button button-outline"
              onClick={() => go("/internal/owner/laporan")}
            >
              Buka laporan
            </button>
          </section>
          <section>
            <h3>Persediaan semua lokasi</h3>
            <p>Pantau dan perbarui stok toko maupun gudang.</p>
            <button
              type="button"
              className="button button-outline"
              onClick={() => go("/internal/owner/persediaan")}
            >
              Buka persediaan
            </button>
          </section>
          <section>
            <h3>Produk</h3>
            <p>Kelola katalog master produk dan rentang usia.</p>
            <button
              type="button"
              className="button button-outline"
              onClick={() => go("/internal/owner/produk")}
            >
              Kelola produk
            </button>
          </section>
        </div>

        <h2 className="workspace-heading">Stok menipis lintas lokasi</h2>
        <div className="dashboard-table">
          <table>
            <thead>
              <tr>
                <th>Lokasi</th>
                <th>Produk / Rak</th>
                <th>Siap jual</th>
                <th>Batas min.</th>
              </tr>
            </thead>
            <tbody>
              {stokMenipis.slice(0, 6).map((row) => (
                <tr key={row.id_persediaan}>
                  <td>
                    <strong>
                      {namaLokasiById(row.id_lokasi, row.kode_lokasi)}
                    </strong>
                  </td>
                  <td>
                    {row.nama_produk} · Rak {row.kode_rak}
                  </td>
                  <td>
                    <strong>{row.stok_tersedia}</strong>
                  </td>
                  <td>{row.batas_stok_minimum}</td>
                </tr>
              ))}
              {stokMenipis.length === 0 && (
                <tr>
                  <td colSpan={4} className="muted">
                    Seluruh stok berada di atas batas minimum.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="owner-actions-row">
          <button
            type="button"
            className="button"
            onClick={() => go("/internal/owner/laporan")}
          >
            Lihat lima laporan lengkap
          </button>
          <button
            type="button"
            className="button button-outline"
            onClick={() => go("/internal/owner/ringkasan")}
          >
            Lihat grafik ringkasan usaha
          </button>
        </div>
      </div>
    );
  }

  return (
    <InternalLayout
      design={OWNER_DESIGN}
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
        Kidz Station · Portal Owner · Terhubung ke API
      </footer>
    </InternalLayout>
  );
}
