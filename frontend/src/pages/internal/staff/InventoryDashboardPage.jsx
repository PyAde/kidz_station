import { useMemo, useState } from "react";
import InternalLayout from "../../../layouts/InternalLayout.jsx";
import { useAuth } from "../../../context/AuthContext.jsx";
import StaffProductsView, { initialProducts } from "./StaffProductsView.jsx";
import {
  getStockMeta,
  StaffDashboardView,
  StaffInventoryLocationView,
  StaffStockAuditView,
  StaffUpdateStockView,
} from "./StaffViews.jsx";

const INITIAL_ITEMS = [
  {
    id: "gundam-a01",
    productName: "RG 1/144 RX-78-2 Gundam",
    shortName: "Gundam",
    sku: "DUM-KS-001",
    rack: "A01",
    total: 10,
    reserved: 2,
    minStock: 3,
    updatedBy: "Dewa",
    updatedAt: "14.32",
    showInSummary: true,
  },
  {
    id: "gundam-a02",
    productName: "RG 1/144 RX-78-2 Gundam",
    shortName: "Gundam",
    sku: "DUM-KS-001",
    rack: "A02",
    total: 2,
    reserved: 1,
    minStock: 3,
    updatedBy: "Dewa",
    updatedAt: "11.10",
    showInSummary: true,
  },
  {
    id: "lego-d01",
    productName: "LEGO Classic",
    shortName: "LEGO Classic",
    sku: "DUM-KS-002",
    rack: "D01",
    total: 0,
    reserved: 0,
    minStock: 2,
    updatedBy: "Dewa",
    updatedAt: "10.15",
    showInSummary: true,
  },
  {
    id: "nerf-e01",
    productName: "NERF Spirit Blades",
    shortName: "NERF",
    sku: "DUM-KS-004",
    rack: "E01",
    total: 3,
    reserved: 1,
    minStock: 3,
    updatedBy: "Dewa",
    updatedAt: "09.40",
    showInSummary: true,
  },
  {
    id: "pooh-f01",
    productName: "Winnie the Pooh",
    shortName: "Winnie the Pooh",
    sku: "DUM-KS-003",
    rack: "F01",
    total: 2,
    reserved: 0,
    minStock: 1,
    updatedBy: "Dewa",
    updatedAt: "09.10",
    showInSummary: false,
  },
  {
    id: "hotwheels-c01",
    productName: "Hot Wheels",
    shortName: "Hot Wheels",
    sku: "DUM-KS-005",
    rack: "C01",
    total: 12,
    reserved: 2,
    minStock: 4,
    updatedBy: "Dewa",
    updatedAt: "08.45",
    showInSummary: false,
  },
];

const STAFF_DESIGN = {
  role: "Staf persediaan",
  scope: "Kidz Station Denpasar",
  nav: ["Dashboard", "Produk", "Persediaan", "Perbarui stok", "Pembaruan stok"],
};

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

function formatNowTime() {
  const now = new Date();
  const hh = String(now.getHours()).padStart(2, "0");
  const mm = String(now.getMinutes()).padStart(2, "0");
  return `${hh}.${mm}`;
}

export default function InventoryDashboardPage({ path = "/internal/staff" }) {
  const { keluar } = useAuth();
  function keluarDariPortal(event) {
    event.preventDefault();
    keluar();
  }

  const [items, setItems] = useState(INITIAL_ITEMS);
  const [products, setProducts] = useState(() =>
    initialProducts(INITIAL_ITEMS),
  );
  const [selectedId, setSelectedId] = useState(INITIAL_ITEMS[0].id);

  const stats = useMemo(() => {
    let totalReady = 0;
    let needReview = 0;
    const productSet = new Set();

    items.forEach((item) => {
      const meta = getStockMeta(item);
      totalReady += meta.ready;
      if (meta.tone !== "success") needReview += 1;
      productSet.add(item.sku);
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

  function handleOpenEdit(id) {
    setSelectedId(id);
    go(`/internal/staff/perbarui/${id}`);
  }

  function handleSaveProduct(product) {
    const previous = products.find((entry) => entry.id === product.id);

    setProducts((current) =>
      previous
        ? current.map((entry) => (entry.id === product.id ? product : entry))
        : [...current, product],
    );

    if (!previous) return;

    // Semua rak yang menyimpan produk ini mengikuti perubahan nama atau SKU.
    setItems((current) =>
      current.map((item) => {
        if (item.sku !== previous.sku) return item;

        return {
          ...item,
          sku: product.sku,
          productName: product.nama_produk,
          shortName:
            previous.nama_produk === product.nama_produk
              ? item.shortName
              : product.nama_produk,
        };
      }),
    );
  }

  function handleSaveStock(updated) {
    setItems((prev) =>
      prev.map((item) =>
        item.id === updated.id
          ? {
              ...updated,
              updatedBy: "Dewa",
              updatedAt: formatNowTime(),
            }
          : item,
      ),
    );
  }

  const routeItemId = path.startsWith("/internal/staff/perbarui/")
    ? path.slice("/internal/staff/perbarui/".length)
    : selectedId;

  const activeItem = items.find((item) => item.id === routeItemId) || items[0];

  let content;

  if (path === "/internal/staff/produk") {
    content = (
      <StaffProductsView products={products} onSave={handleSaveProduct} />
    );
  } else if (path === "/internal/staff/persediaan") {
    content = (
      <StaffInventoryLocationView
        items={items}
        stats={stats}
        onOpenEdit={handleOpenEdit}
      />
    );
  } else if (path.startsWith("/internal/staff/perbarui")) {
    content = (
      <StaffUpdateStockView
        key={activeItem.id}
        item={activeItem}
        onSave={handleSaveStock}
        go={go}
      />
    );
  } else if (path === "/internal/staff/pembaruan") {
    content = (
      <StaffStockAuditView items={items} go={go} onOpenEdit={handleOpenEdit} />
    );
  } else {
    content = (
      <StaffDashboardView
        items={items}
        stats={stats}
        go={go}
        onOpenEdit={handleOpenEdit}
      />
    );
  }

  return (
    <InternalLayout
      design={STAFF_DESIGN}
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
        Kidz Station · Operasional toko · Data simulasi
      </footer>
    </InternalLayout>
  );
}
