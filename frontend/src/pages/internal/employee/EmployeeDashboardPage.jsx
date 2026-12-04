import { useCallback, useEffect, useMemo, useState } from "react";
import InternalLayout from "../../../layouts/InternalLayout.jsx";
import { useAuth } from "../../../context/AuthContext.jsx";
import { ambilLokasiPublik } from "../../../services/inventoryService.js";
import {
  ambilDaftarMember,
  ambilDaftarNota,
  ambilDaftarPromo,
  ambilMetodePembayaran,
  ambilNota,
  ambilProdukKasir,
  hapusMember,
  ubahStatusMember,
} from "../../../services/transactionService.js";
import {
  EmployeeCreateDraftView,
  EmployeeCustomersView,
  EmployeeOtherStoresStockView,
  EmployeeTransactionDetailView,
  EmployeeTransactionSuccessView,
  EmployeeTransactionsView,
  formatRupiah,
  StatusBadge,
} from "./EmployeeViews.jsx";

const NAV_ITEMS = [
  "Dashboard",
  "Daftar nota",
  "Buat nota",
  "Pelanggan",
  "Stok toko lain",
];

const NAV_TO_PATH = {
  Dashboard: "/internal/karyawan",
  "Daftar nota": "/internal/karyawan/transaksi",
  "Buat nota": "/internal/karyawan/transaksi/baru",
  Pelanggan: "/internal/karyawan/pelanggan",
  "Stok toko lain": "/internal/karyawan/stok-toko-lain",
};

const DASHBOARD_PATH = "/internal/karyawan";

function go(targetPath) {
  window.location.hash = `#${targetPath}`;
}

function getActiveNav(path) {
  if (path === "/internal/karyawan/transaksi/baru") return "Buat nota";
  if (path.startsWith("/internal/karyawan/transaksi")) return "Daftar nota";
  if (path === "/internal/karyawan/pelanggan") return "Pelanggan";
  if (path === "/internal/karyawan/stok-toko-lain") return "Stok toko lain";
  return "Dashboard";
}

// Ringkasan nota toko untuk dashboard: 6 nota terbaru serta jumlah draft dan selesai.
// Jumlah diambil dari field total respons daftar (batas=1), tanpa memuat semua nota.
async function ambilRingkasNota(signal) {
  const [terbaru, draft, selesai] = await Promise.all([
    ambilDaftarNota({ batas: 6, signal }),
    ambilDaftarNota({ status: "draft", batas: 1, signal }),
    ambilDaftarNota({ status: "selesai", batas: 1, signal }),
  ]);
  return {
    terbaru: terbaru?.data ?? [],
    draft: draft?.total ?? 0,
    selesai: selesai?.total ?? 0,
  };
}

export default function EmployeeDashboardPage({ path = "/internal/karyawan" }) {
  const { sesi, keluar } = useAuth();
  const pengguna = sesi?.pengguna;
  // Cache nota lengkap yang baru dibuka/diubah di sesi ini, hanya untuk
  // initialNota di halaman detail. Daftar nota sendiri selalu dari server.
  const [transactions, setTransactions] = useState([]);
  const [ringkasNota, setRingkasNota] = useState(null);
  const [ringkasError, setRingkasError] = useState("");
  const [storeProducts, setStoreProducts] = useState([]);
  const [promos, setPromos] = useState([]);
  const [paymentMethods, setPaymentMethods] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [totalCustomers, setTotalCustomers] = useState(0);
  const [locations, setLocations] = useState([]);
  const [lastPaymentMeta, setLastPaymentMeta] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  function keluarDariPortal(event) {
    event.preventDefault();
    keluar();
  }

  const upsertNota = useCallback((nota) => {
    if (!nota?.id_transaksi) return;
    setTransactions((prev) => {
      const exists = prev.some((t) => t.id_transaksi === nota.id_transaksi);
      return exists
        ? prev.map((t) => (t.id_transaksi === nota.id_transaksi ? nota : t))
        : [nota, ...prev];
    });
  }, []);

  // Ringkasan dashboard dimuat ulang setiap kali halaman dashboard dibuka,
  // sehingga nota buatan kasir lain di toko yang sama ikut terlihat.
  const diDashboard = path === DASHBOARD_PATH;
  useEffect(() => {
    if (!diDashboard) return undefined;
    const controller = new AbortController();
    setRingkasError("");
    ambilRingkasNota(controller.signal)
      .then(setRingkasNota)
      .catch((err) => {
        if (err.name === "AbortError") return;
        setRingkasError(err.message || "Gagal memuat nota toko.");
      });
    return () => controller.abort();
  }, [diDashboard]);

  const muatDataKasir = useCallback(
    async (signal) => {
      setLoading(true);
      setLoadError("");
      try {
        const [produkList, promoList, metodeList, memberRes, lokasiList] =
          await Promise.all([
            ambilProdukKasir({ signal }),
            ambilDaftarPromo({ signal }),
            ambilMetodePembayaran({ signal }),
            ambilDaftarMember({ batas: 50, offset: 0, signal }),
            ambilLokasiPublik({ signal }).catch(() => []),
          ]);

        setStoreProducts(produkList);
        setPromos(promoList);
        setPaymentMethods(metodeList);
        setCustomers(memberRes?.data ?? []);
        setTotalCustomers(memberRes?.total ?? 0);
        setLocations(lokasiList);
      } catch (err) {
        if (err.name === "AbortError") return;
        setLoadError(err.message || "Gagal memuat data kasir dari server.");
      } finally {
        if (!signal?.aborted) setLoading(false);
      }
    },
    [],
  );

  useEffect(() => {
    const controller = new AbortController();
    muatDataKasir(controller.signal);
    return () => controller.abort();
  }, [muatDataKasir]);

  const locationLabel = useMemo(() => {
    const toko = locations.find((loc) => loc.id_lokasi === pengguna?.id_lokasi);
    if (toko?.nama_lokasi) return toko.nama_lokasi;
    if (pengguna?.id_lokasi) return `Toko #${pengguna.id_lokasi}`;
    return "Toko penempatan";
  }, [locations, pengguna?.id_lokasi]);

  const actorLabel = pengguna
    ? [pengguna.nama_lengkap, pengguna.jabatan].filter(Boolean).join(" · ")
    : "Pegawai toko";

  const design = useMemo(
    () => ({
      role: "Pegawai toko",
      scope: locationLabel,
      nav: NAV_ITEMS,
    }),
    [locationLabel],
  );

  function handleAction(name) {
    const next = NAV_TO_PATH[name];
    if (next) go(next);
  }

  async function handleOpenById(idTransaksi) {
    const nota = await ambilNota(idTransaksi);
    upsertNota(nota);
    return nota;
  }

  async function handleFinalized(finalizedNota, paymentMeta) {
    upsertNota(finalizedNota);
    setLastPaymentMeta(paymentMeta);
    // Segarkan stok toko dan saldo poin member setelah transaksi selesai.
    try {
      const [produkBaru, memberRes] = await Promise.all([
        ambilProdukKasir(),
        ambilDaftarMember({ batas: 50, offset: 0 }),
      ]);
      setStoreProducts(produkBaru);
      setCustomers(memberRes?.data ?? []);
      setTotalCustomers(memberRes?.total ?? 0);
    } catch {
      // Abaikan jika refresh sekunder gagal; nota utama sudah tersimpan.
    }
  }

  function handleMemberCreated(newMember) {
    setCustomers((prev) => [newMember, ...prev]);
    setTotalCustomers((prev) => prev + 1);
  }

  async function handleChangeMemberStatus(idPelanggan, statusMember) {
    const updated = await ubahStatusMember(idPelanggan, statusMember);
    setCustomers((prev) =>
      prev.map((c) => (c.id_pelanggan === updated.id_pelanggan ? updated : c)),
    );
    return updated;
  }

  async function handleDeleteMember(idPelanggan) {
    await hapusMember(idPelanggan);
    setCustomers((prev) => prev.filter((c) => c.id_pelanggan !== idPelanggan));
    setTotalCustomers((prev) => Math.max(prev - 1, 0));
  }

  const notaTerbaru = ringkasNota?.terbaru ?? [];

  const activeNav = getActiveNav(path);
  let content;

  if (loading && storeProducts.length === 0 && customers.length === 0) {
    content = (
      <section className="owner-section">
        <p className="muted">Memuat data kasir dan member dari server...</p>
      </section>
    );
  } else if (
    loadError &&
    storeProducts.length === 0 &&
    customers.length === 0
  ) {
    content = (
      <section className="owner-section">
        <div className="owner-callout staff-callout-danger" role="alert">
          <strong>Gagal memuat data kasir</strong>
          {loadError}
        </div>
        <div className="owner-actions-row">
          <button
            type="button"
            className="button"
            onClick={() => muatDataKasir()}
          >
            Coba lagi
          </button>
        </div>
      </section>
    );
  } else if (path === "/internal/karyawan/transaksi") {
    content = (
      <EmployeeTransactionsView
        locationLabel={locationLabel}
        onOpenById={handleOpenById}
        go={go}
      />
    );
  } else if (path === "/internal/karyawan/transaksi/baru") {
    content = (
      <EmployeeCreateDraftView
        storeProducts={storeProducts}
        locationLabel={locationLabel}
        actorLabel={actorLabel}
        onNotaSaved={upsertNota}
        go={go}
      />
    );
  } else if (
    path.startsWith("/internal/karyawan/transaksi/") &&
    path.endsWith("/selesai")
  ) {
    const notaId = path
      .slice("/internal/karyawan/transaksi/".length)
      .replace(/\/selesai$/, "");
    const trx = transactions.find((t) => String(t.id_transaksi) === notaId);
    content = (
      <EmployeeTransactionSuccessView
        idTransaksi={notaId}
        initialNota={trx}
        paymentMeta={lastPaymentMeta}
        go={go}
      />
    );
  } else if (path.startsWith("/internal/karyawan/transaksi/")) {
    const notaId = path.slice("/internal/karyawan/transaksi/".length);
    const trx = transactions.find((t) => String(t.id_transaksi) === notaId);
    content = (
      <EmployeeTransactionDetailView
        key={notaId}
        idTransaksi={notaId}
        initialNota={trx}
        storeProducts={storeProducts}
        promos={promos}
        paymentMethods={paymentMethods}
        locationLabel={locationLabel}
        onNotaSaved={upsertNota}
        onFinalized={handleFinalized}
        go={go}
      />
    );
  } else if (path === "/internal/karyawan/pelanggan") {
    content = (
      <EmployeeCustomersView
        customers={customers}
        totalCustomers={totalCustomers}
        onMemberCreated={handleMemberCreated}
        onDeleteMember={handleDeleteMember}
        onChangeMemberStatus={handleChangeMemberStatus}
      />
    );
  } else if (path === "/internal/karyawan/stok-toko-lain") {
    content = <EmployeeOtherStoresStockView />;
  } else {
    content = (
      <div className="owner-section">
        <div className="owner-header-block">
          <div className="workspace-accent" />
          <p className="eyebrow">DASHBOARD PEGAWAI TOKO</p>
          <h1>Halo, {pengguna?.nama_lengkap || "Kasir"}</h1>
          <p className="muted">
            {locationLabel} · {actorLabel}
          </p>
        </div>

        <div className="metric-grid">
          <section className="metric">
            <p>Produk siap jual di toko</p>
            <h2>{storeProducts.length} posisi rak</h2>
            <p className="small">Berstatus Dijual dengan stok &gt; 0</p>
          </section>
          <section className="metric">
            <p>Member terdaftar</p>
            <h2>{totalCustomers} member</h2>
            <p className="small">Dapat dicari lewat nomor member / telepon</p>
          </section>
          <section className="metric">
            <p>Nota toko ini</p>
            <h2>
              {ringkasNota
                ? `${ringkasNota.draft} draft · ${ringkasNota.selesai} selesai`
                : "—"}
            </h2>
            <p className="small">Draft dapat dilanjutkan oleh kasir mana pun</p>
          </section>
        </div>

        <h2 className="workspace-heading">Akses cepat</h2>
        <div className="quick-actions" style={{ "--action-count": 3 }}>
          <section>
            <h3>Buat nota baru</h3>
            <p>Catat pembelian member atau nonmember di toko ini.</p>
            <button
              type="button"
              className="button"
              onClick={() => go("/internal/karyawan/transaksi/baru")}
            >
              + Buat nota
            </button>
          </section>
          <section>
            <h3>Meja kasir</h3>
            <p>Lanjutkan draft atau buka nota berdasarkan ID transaksi.</p>
            <button
              type="button"
              className="button button-outline"
              onClick={() => go("/internal/karyawan/transaksi")}
            >
              Buka daftar nota
            </button>
          </section>
          <section>
            <h3>Member</h3>
            <p>Cari member lewat telepon/nomor atau daftarkan member baru.</p>
            <button
              type="button"
              className="button button-outline"
              onClick={() => go("/internal/karyawan/pelanggan")}
            >
              Buka member
            </button>
          </section>
        </div>

        <h2 className="workspace-heading">Nota terbaru di toko ini</h2>
        {ringkasError && (
          <div className="owner-callout staff-callout-danger" role="alert">
            <strong>Gagal memuat nota toko</strong>
            {ringkasError}
          </div>
        )}
        <div className="dashboard-table">
          <table>
            <thead>
              <tr>
                <th>Nomor nota</th>
                <th>Pembeli</th>
                <th>Dibuat oleh</th>
                <th>Status</th>
                <th>Total bayar</th>
                <th>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {!ringkasNota && !ringkasError ? (
                <tr>
                  <td colSpan={6} className="muted">
                    Memuat nota toko...
                  </td>
                </tr>
              ) : notaTerbaru.length === 0 ? (
                <tr>
                  <td colSpan={6} className="muted">
                    Belum ada nota di toko ini. Klik &ldquo;+ Buat nota&rdquo;
                    untuk mencatat pembelian pertama.
                  </td>
                </tr>
              ) : (
                notaTerbaru.map((trx) => {
                  const namaPembeli = trx.pelanggan
                    ? `${trx.pelanggan.nama_pelanggan} (${trx.pelanggan.nomor_member})`
                    : "Nonmember";
                  const total = trx.total_bayar;
                  return (
                    <tr key={trx.id_transaksi}>
                      <td>
                        <strong>{trx.nomor_nota}</strong>
                      </td>
                      <td>{namaPembeli}</td>
                      <td>{trx.nama_pembuat}</td>
                      <td>
                        <StatusBadge value={trx.status_transaksi} />
                      </td>
                      <td>{formatRupiah(total)}</td>
                      <td>
                        <button
                          type="button"
                          className="button button-outline"
                          onClick={() =>
                            go(
                              `/internal/karyawan/transaksi/${trx.id_transaksi}`,
                            )
                          }
                        >
                          {trx.status_transaksi === "draft"
                            ? "Lanjutkan"
                            : "Lihat detail"}
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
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
        Kidz Station · Portal Kasir · {locationLabel}
      </footer>
    </InternalLayout>
  );
}
