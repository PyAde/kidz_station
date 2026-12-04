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
import StaffProductsView from "./StaffProductsView.jsx";
import {
  getStockMeta,
  StaffDashboardView,
  StaffInventoryLocationView,
  StaffStockAuditView,
  StaffUpdateStockView,
} from "./StaffViews.jsx";

const NAV_ITEMS = [
  "Dashboard",
  "Produk",
  "Persediaan",
  "Perbarui stok",
  "Pembaruan stok",
];

const NAV_TO_PATH = {
  Dashboard: "/internal/staff",
  Produk: "/internal/staff/produk",
  Persediaan: "/internal/staff/persediaan",
  "Perbarui stok": "/internal/staff/perbarui",
  "Pembaruan stok": "/internal/staff/pembaruan",
};

function go(targetPath) {
  window.location.hash = `#${targetPath}`;
}

function getActiveNav(path) {
  if (path === "/internal/staff/persediaan") return "Persediaan";
  if (path.startsWith("/internal/staff/perbarui")) return "Perbarui stok";
  if (path === "/internal/staff/pembaruan") return "Pembaruan stok";
  if (path === "/internal/staff/produk") return "Produk";
  return "Dashboard";
}

export default function InventoryDashboardPage({ path = "/internal/staff" }) {
  const { sesi, keluar } = useAuth();
  const pengguna = sesi?.pengguna;

  const [items, setItems] = useState([]);
  const [products, setProducts] = useState([]);
  const [ageRanges, setAgeRanges] = useState([]);
  const [locations, setLocations] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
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
      const [persediaanList, produkList, rentangList, lokasiList] =
        await Promise.all([
          ambilDaftarPersediaan({ signal }),
          ambilDaftarProduk({ signal }),
          ambilRentangUsia({ signal }),
          ambilLokasiPublik({ signal }).catch(() => []),
        ]);

      setItems(persediaanList);
      setProducts(produkList);
      setAgeRanges(rentangList);
      setLocations(lokasiList);
      setSelectedId((prev) => {
        if (
          prev &&
          persediaanList.some((entry) => entry.id_persediaan === prev)
        ) {
          return prev;
        }
        return persediaanList[0]?.id_persediaan ?? null;
      });
    } catch (error) {
      if (error.name === "AbortError") return;
      setLoadError(
        error.message || "Gagal memuat data persediaan dari server.",
      );
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    muatData(controller.signal);
    return () => controller.abort();
  }, [muatData]);

  const locationLabel = useMemo(() => {
    const idLokasi = pengguna?.id_lokasi;
    const toko = locations.find((loc) => loc.id_lokasi === idLokasi);
    if (toko?.nama_lokasi) return toko.nama_lokasi;
    if (items[0]?.kode_lokasi) return `Lokasi ${items[0].kode_lokasi}`;
    if (idLokasi) return `Lokasi #${idLokasi}`;
    return "Lokasi penempatan";
  }, [pengguna?.id_lokasi, locations, items]);

  const actorLabel = pengguna
    ? [pengguna.nama_lengkap, pengguna.jabatan].filter(Boolean).join(" · ")
    : "Staf persediaan";

  const staffDesign = useMemo(
    () => ({
      role: "Staf persediaan",
      scope: locationLabel,
      nav: NAV_ITEMS,
    }),
    [locationLabel],
  );

  const stats = useMemo(() => {
    let totalReady = 0;
    let needReview = 0;
    const productSet = new Set();

    items.forEach((item) => {
      const meta = getStockMeta(item);
      totalReady += meta.ready;
      if (meta.tone !== "success") needReview += 1;
      productSet.add(item.id_produk);
    });

    return {
      totalReady,
      needReview,
      uniqueProducts: productSet.size,
      totalRacks: items.length,
    };
  }, [items]);

  function handleAction(name) {
    const next = NAV_TO_PATH[name];
    if (next) go(next);
  }

  function handleOpenEdit(idPersediaan) {
    setSelectedId(idPersediaan);
    go(`/internal/staff/perbarui/${idPersediaan}`);
  }

  async function handleSaveProduct(draftProduct) {
    const saved = draftProduct.id_produk
      ? await ubahProduk(draftProduct.id_produk, draftProduct)
      : await tambahProduk(draftProduct);

    setProducts((current) =>
      draftProduct.id_produk
        ? current.map((entry) =>
            entry.id_produk === saved.id_produk ? saved : entry,
          )
        : [saved, ...current],
    );

    if (draftProduct.id_produk) {
      setItems((current) =>
        current.map((item) =>
          item.id_produk === saved.id_produk
            ? { ...item, nama_produk: saved.nama_produk }
            : item,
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
    setItems((current) => [...current, created]);
    return created;
  }

  async function handleSaveStock(idPersediaan, payload) {
    const updated = await ubahPersediaan(idPersediaan, payload);
    setItems((current) =>
      current.map((item) =>
        item.id_persediaan === updated.id_persediaan ? updated : item,
      ),
    );
    return updated;
  }

  const routeItemId = path.startsWith("/internal/staff/perbarui/")
    ? Number(path.slice("/internal/staff/perbarui/".length))
    : selectedId;

  const activeItem =
    items.find((item) => item.id_persediaan === routeItemId) ||
    items[0] ||
    null;

  let content;

  if (loading && items.length === 0 && products.length === 0) {
    content = (
      <section className="owner-section">
        <p className="muted">
          Memuat data produk dan persediaan dari server...
        </p>
      </section>
    );
  } else if (loadError && items.length === 0 && products.length === 0) {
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
  } else if (path === "/internal/staff/produk") {
    content = (
      <StaffProductsView
        products={products}
        ageRanges={ageRanges}
        onSave={handleSaveProduct}
        onDelete={handleDeleteProduct}
        loading={loading}
      />
    );
  } else if (path === "/internal/staff/persediaan") {
    content = (
      <StaffInventoryLocationView
        items={items}
        products={products}
        stats={stats}
        locationLabel={locationLabel}
        onOpenEdit={handleOpenEdit}
        onCreateStock={handleCreateStock}
      />
    );
  } else if (path.startsWith("/internal/staff/perbarui")) {
    content = activeItem ? (
      <StaffUpdateStockView
        key={activeItem.id_persediaan}
        item={activeItem}
        items={items}
        locationLabel={locationLabel}
        actorLabel={actorLabel}
        onSelectItem={handleOpenEdit}
        onSave={handleSaveStock}
        go={go}
      />
    ) : (
      <section className="owner-section">
        <h1>Perbarui stok</h1>
        <p className="muted">
          Belum ada catatan persediaan di lokasi ini. Tambahkan stok rak dari
          menu Persediaan terlebih dahulu.
        </p>
        <div className="owner-actions-row">
          <button
            type="button"
            className="button"
            onClick={() => go("/internal/staff/persediaan")}
          >
            Buka persediaan
          </button>
        </div>
      </section>
    );
  } else if (path === "/internal/staff/pembaruan") {
    content = (
      <StaffStockAuditView
        items={items}
        locationLabel={locationLabel}
        go={go}
        onOpenEdit={handleOpenEdit}
      />
    );
  } else {
    content = (
      <StaffDashboardView
        items={items}
        stats={stats}
        locationLabel={locationLabel}
        go={go}
        onOpenEdit={handleOpenEdit}
      />
    );
  }

  return (
    <InternalLayout
      design={staffDesign}
      onAction={handleAction}
      activeNav={getActiveNav(path)}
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
        Kidz Station · Portal Staf Persediaan · {locationLabel}
      </footer>
    </InternalLayout>
  );
}
