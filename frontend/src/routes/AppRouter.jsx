import { Component, lazy, Suspense, useEffect, useState } from "react";
import LoadingState from "../components/common/LoadingState.jsx";
import { PORTAL } from "../context/AuthContext.jsx";
import RequireAuth from "./RequireAuth.jsx";

const Home = lazy(() => import("../pages/public/HomePage.jsx"));
const Catalog = lazy(() => import("../pages/public/CatalogPage.jsx"));
const Product = lazy(() => import("../pages/public/ProductDetailPage.jsx"));
const Locations = lazy(() => import("../pages/public/StoreLocationsPage.jsx"));
const Login = lazy(() => import("../pages/internal/LoginPage.jsx"));
const Owner = lazy(
  () => import("../pages/internal/owner/OwnerDashboardPage.jsx"),
);
const Employee = lazy(
  () => import("../pages/internal/employee/EmployeeDashboardPage.jsx"),
);
const Inventory = lazy(
  () => import("../pages/internal/staff/InventoryDashboardPage.jsx"),
);

const HALAMAN_PERAN = { owner: Owner, karyawan: Employee, staff: Inventory };

class PageBoundary extends Component {
  state = { error: false };
  static getDerivedStateFromError() {
    return { error: true };
  }
  render() {
    return this.state.error ? (
      <main className="empty-state" role="alert">
        <h1>Halaman tidak dapat dimuat</h1>
        <p>Periksa koneksi lalu muat ulang halaman.</p>
        <button className="button" onClick={() => window.location.reload()}>
          Coba lagi
        </button>
        <a href="#/">Kembali ke beranda</a>
      </main>
    ) : (
      this.props.children
    );
  }
}

// Rute #/pratinjau/<peran>/... lama dialihkan ke rute portal yang dijaga login.
function Alihkan({ ke }) {
  useEffect(() => {
    window.location.replace(`#${ke}`);
  }, [ke]);
  return null;
}

function rutePeran(path) {
  return Object.keys(PORTAL).find(
    (peran) =>
      path === PORTAL[peran].path || path.startsWith(`${PORTAL[peran].path}/`),
  );
}

// Hash dipilih karena repo belum mempunyai router; berjalan pada base path statis
// tanpa menambah library atau mengharuskan server rewrite. Bukan mekanisme izin.
export default function AppRouter() {
  const [hash, setHash] = useState(window.location.hash.slice(1) || "/");
  useEffect(() => {
    const update = () => setHash(window.location.hash.slice(1) || "/");
    window.addEventListener("hashchange", update);
    return () => window.removeEventListener("hashchange", update);
  }, []);
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [hash]);
  const [path, search = ""] = hash.split("?");
  const params = new URLSearchParams(search);
  const peranPortal = rutePeran(path);
  let page;
  if (path === "/") page = <Home />;
  else if (path === "/katalog") page = <Catalog params={params} />;
  else if (path.startsWith("/produk/")) page = <Product id={path.slice(8)} />;
  else if (path === "/lokasi") page = <Locations params={params} />;
  else if (path.startsWith("/pratinjau/"))
    page = <Alihkan ke={`/internal/${path.slice("/pratinjau/".length)}`} />;
  else if (peranPortal) {
    const Halaman = HALAMAN_PERAN[peranPortal];
    page = (
      <RequireAuth peran={peranPortal}>
        <Halaman path={path} />
      </RequireAuth>
    );
  }
  else if (
    path === "/internal" ||
    path === "/internal/login" ||
    path.startsWith("/internal/login/")
  )
  page = <Login />;
  else
    page = (
      <main className="empty-state">
        <h1>Halaman tidak ditemukan</h1>
        <a className="button" href="#/">
          Kembali ke beranda
        </a>
      </main>
    );
  return (
   <PageBoundary
  key={hash.replace(
    /^(\/internal\/karyawan\/transaksi\/\d+)\/selesai(?=\?|$)/,
    "$1",
  )}>
      <Suspense fallback={<LoadingState />}>{page}</Suspense>
    </PageBoundary>
  );
}
