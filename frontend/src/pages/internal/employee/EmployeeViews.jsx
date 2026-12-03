import { useEffect, useMemo, useState } from "react";
import { ambilJson } from "../../../services/apiClient.js";
import {
  ambilNota,
  batalkanNota,
  buatNotaDraft,
  cariMember,
  hapusBarisNota,
  lepasPromoNota,
  pasangPromoNota,
  selesaikanNota,
  tambahBarisNota,
  tambahMember,
  ubahBarisNota,
  ubahMemberNota,
} from "../../../services/transactionService.js";

export function formatRupiah(amount) {
  const safe = Number.isFinite(Number(amount)) ? Number(amount) : 0;
  return `Rp${Math.max(0, Math.round(safe)).toLocaleString("id-ID")}`;
}

export function formatWaktu(isoString) {
  if (!isoString) return "—";
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return isoString;
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

export function formatRentangUsia(rentang) {
  if (!rentang) return "Semua usia";
  if (rentang.usia_akhir === null || rentang.usia_akhir === undefined) {
    return `${rentang.usia_awal}+ tahun`;
  }
  return `${rentang.usia_awal}–${rentang.usia_akhir} tahun`;
}

export function normalizePhone(raw) {
  const digits = String(raw || "").replace(/[^0-9]/g, "");
  if (digits.startsWith("62")) return `0${digits.slice(2)}`;
  return digits;
}

export function labelStatus(status) {
  const s = String(status || "").toLowerCase();
  if (s === "selesai") return "Selesai";
  if (s === "dibatalkan") return "Dibatalkan";
  if (s === "draft") return "Draft";
  return status || "—";
}

export function StatusBadge({ value }) {
  const lower = String(value || "").toLowerCase();
  const tone =
    lower === "selesai" || lower === "aktif" || lower === "cukup"
      ? "success"
      : lower === "dibatalkan" || lower === "habis" || lower === "nonaktif"
        ? "danger"
        : "warning";
  return <span className={`status status-${tone}`}>{labelStatus(value)}</span>;
}

function isTunaiMethod(method) {
  return (
    String(method?.nama_metode || "")
      .trim()
      .toLowerCase() === "tunai"
  );
}

function usiaSesuaiRentang(usia, rentang) {
  if (!rentang) return true;
  if (usia < rentang.usia_awal) return false;
  if (rentang.usia_akhir !== null && rentang.usia_akhir !== undefined) {
    return usia <= rentang.usia_akhir;
  }
  return true;
}

/* 1. DAFTAR NOTA / MEJA KASIR */
export function EmployeeTransactionsView({
  transactions,
  locationLabel,
  onOpenById,
  go,
}) {
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("Semua");
  const [openIdInput, setOpenIdInput] = useState("");
  const [openLoading, setOpenLoading] = useState(false);
  const [openError, setOpenError] = useState("");

  const draftCount = transactions.filter(
    (t) => t.status_transaksi === "draft",
  ).length;
  const doneCount = transactions.filter(
    (t) => t.status_transaksi === "selesai",
  ).length;
  const memberCount = transactions.filter((t) => t.pelanggan !== null).length;

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return transactions.filter((trx) => {
      const matchStatus =
        statusFilter === "Semua" || trx.status_transaksi === statusFilter;
      const namaPembeli = trx.pelanggan?.nama_pelanggan || "Nonmember";
      const matchQuery =
        !q ||
        String(trx.id_transaksi).includes(q) ||
        trx.nomor_nota.toLowerCase().includes(q) ||
        namaPembeli.toLowerCase().includes(q);
      return matchStatus && matchQuery;
    });
  }, [transactions, query, statusFilter]);

  async function handleOpenIdSubmit(e) {
    e.preventDefault();
    const idAngka = Number(openIdInput.trim());
    if (!Number.isInteger(idAngka) || idAngka <= 0) {
      setOpenError("Masukkan ID transaksi berupa angka positif (misal: 1).");
      return;
    }

    setOpenLoading(true);
    setOpenError("");
    try {
      const nota = await onOpenById(idAngka);
      setOpenIdInput("");
      go(`/internal/karyawan/transaksi/${nota.id_transaksi}`);
    } catch (err) {
      setOpenError(err.message || "Nota tidak dapat dibuka.");
    } finally {
      setOpenLoading(false);
    }
  }

  return (
    <div className="owner-section">
      <div className="owner-header-block">
        <div className="workspace-accent" />
        <p className="eyebrow">
          TRANSAKSI TOKO · {locationLabel.toUpperCase()}
        </p>
        <h1>Meja kasir</h1>
        <p className="muted">
          Buat nota baru atau lanjutkan draft nota di toko tempatmu bertugas.
        </p>
      </div>

      <div className="metric-grid">
        <section className="metric">
          <p>Nota draft (sesi ini)</p>
          <h2>{draftCount} draft</h2>
          <p className="small">Dapat dilanjutkan atau dibatalkan</p>
        </section>
        <section className="metric">
          <p>Transaksi selesai (sesi ini)</p>
          <h2>{doneCount} nota</h2>
          <p className="small">Sudah dibayar di toko</p>
        </section>
        <section className="metric">
          <p>Pembeli member</p>
          <h2>{memberCount} nota</h2>
          <p className="small">Dari nota yang dibuka sesi ini</p>
        </section>
      </div>

      <form className="owner-card" onSubmit={handleOpenIdSubmit}>
        <h2 className="workspace-heading" style={{ marginTop: 0 }}>
          Lanjutkan atau lihat nota berdasarkan ID transaksi
        </h2>
        <div className="owner-toolbar" style={{ marginBottom: 0 }}>
          <label className="owner-field" style={{ maxWidth: "280px" }}>
            ID Transaksi
            <input
              type="number"
              min="1"
              step="1"
              placeholder="Contoh: 1"
              value={openIdInput}
              onChange={(e) => {
                setOpenIdInput(e.target.value);
                setOpenError("");
              }}
              required
            />
          </label>
          <button
            type="submit"
            className="button button-outline"
            disabled={openLoading}
          >
            {openLoading ? "Mencari..." : "Buka nota"}
          </button>
          <button
            type="button"
            className="button"
            onClick={() => go("/internal/karyawan/transaksi/baru")}
          >
            + Buat nota baru
          </button>
        </div>
        {openError && (
          <div
            className="login-error-box"
            role="alert"
            style={{ marginTop: "12px" }}
          >
            {openError}
          </div>
        )}
        <p
          className="small muted"
          style={{ marginTop: "10px", marginBottom: 0 }}
        >
          Draft buatan kasir lain pada toko yang sama bisa dilanjutkan dengan
          memasukkan ID transaksinya di sini.
        </p>
      </form>

      <div className="owner-toolbar">
        <div className="owner-field">
          <label htmlFor="emp-search-trx">Filter nota sesi ini</label>
          <input
            id="emp-search-trx"
            type="search"
            placeholder="Nomor nota, ID, atau nama pembeli"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
        <div className="owner-field" style={{ maxWidth: "200px" }}>
          <label htmlFor="emp-filter-status">Status</label>
          <select
            id="emp-filter-status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="Semua">Semua status</option>
            <option value="draft">Draft</option>
            <option value="selesai">Selesai</option>
            <option value="dibatalkan">Dibatalkan</option>
          </select>
        </div>
      </div>

      <div className="dashboard-table">
        <table>
          <thead>
            <tr>
              <th>Nomor nota</th>
              <th>Pembeli</th>
              <th>Barang</th>
              <th>Total bayar</th>
              <th>Status</th>
              <th>Aksi</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={6} className="muted">
                  Belum ada nota pada daftar sesi ini. Klik &ldquo;+ Buat nota
                  baru&rdquo; atau buka nota yang sudah ada dengan ID transaksi.
                </td>
              </tr>
            ) : (
              filtered.map((trx) => {
                const namaPembeli = trx.pelanggan
                  ? `${trx.pelanggan.nama_pelanggan} (${trx.pelanggan.nomor_member})`
                  : "Nonmember";
                const totalNilai =
                  trx.pembayaran?.jumlah_pembayaran ??
                  trx.ringkasan?.total_bayar ??
                  0;
                return (
                  <tr key={trx.id_transaksi}>
                    <td>
                      <strong>{trx.nomor_nota}</strong>
                      <div className="small muted">
                        ID #{trx.id_transaksi} ·{" "}
                        {formatWaktu(trx.tanggal_transaksi)}
                      </div>
                    </td>
                    <td>{namaPembeli}</td>
                    <td>{(trx.baris ?? []).length} baris</td>
                    <td>{formatRupiah(totalNilai)}</td>
                    <td>
                      <StatusBadge value={trx.status_transaksi} />
                    </td>
                    <td>
                      <button
                        type="button"
                        className="button button-outline"
                        onClick={() =>
                          go(`/internal/karyawan/transaksi/${trx.id_transaksi}`)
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

      <div className="dashboard-mobile-cards">
        {filtered.map((trx) => {
          const namaPembeli = trx.pelanggan
            ? `${trx.pelanggan.nama_pelanggan} (${trx.pelanggan.nomor_member})`
            : "Nonmember";
          const totalNilai =
            trx.pembayaran?.jumlah_pembayaran ??
            trx.ringkasan?.total_bayar ??
            0;
          return (
            <article key={trx.id_transaksi}>
              <h3>
                {trx.nomor_nota} (ID #{trx.id_transaksi})
              </h3>
              <p>Pembeli: {namaPembeli}</p>
              <p>Total: {formatRupiah(totalNilai)}</p>
              <p>
                <StatusBadge value={trx.status_transaksi} />
              </p>
              <button
                type="button"
                className="button button-outline"
                onClick={() =>
                  go(`/internal/karyawan/transaksi/${trx.id_transaksi}`)
                }
              >
                {trx.status_transaksi === "draft"
                  ? "Lanjutkan"
                  : "Lihat detail"}
              </button>
            </article>
          );
        })}
      </div>
    </div>
  );
}

/* 2. BUAT NOTA BARU (DRAFT -> POST /api/internal/transaksi + POST .../baris) */
export function EmployeeCreateDraftView({
  storeProducts,
  locationLabel,
  actorLabel,
  onNotaSaved,
  go,
}) {
  const [memberKeyword, setMemberKeyword] = useState("");
  const [selectedMember, setSelectedMember] = useState(null);
  const [memberSearching, setMemberSearching] = useState(false);
  const [memberError, setMemberError] = useState("");

  const [productQuery, setProductQuery] = useState("");
  const [qtyInput, setQtyInput] = useState("1");
  const [ageInput, setAgeInput] = useState("");
  const [discInput, setDiscInput] = useState("0");
  const [stagedItems, setStagedItems] = useState([]);
  const [warning, setWarning] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const catalogMatches = useMemo(() => {
    const q = productQuery.trim().toLowerCase();
    const list = q
      ? storeProducts.filter((item) =>
          `${item.nama_produk} ${item.sku} ${item.kode_rak}`
            .toLowerCase()
            .includes(q),
        )
      : storeProducts;
    return list.slice(0, 8);
  }, [storeProducts, productQuery]);

  async function handleSearchMember(e) {
    e.preventDefault();
    const kata = memberKeyword.trim();
    if (!kata) {
      setSelectedMember(null);
      setMemberError("");
      return;
    }

    setMemberSearching(true);
    setMemberError("");
    try {
      const found = await cariMember(kata);
      setSelectedMember(found);
    } catch (err) {
      setSelectedMember(null);
      setMemberError(err.message || "Member tidak ditemukan.");
    } finally {
      setMemberSearching(false);
    }
  }

  function addItemFromStock(stock) {
    setWarning("");
    const qty = parseInt(qtyInput, 10);
    // Usia opsional: kosong berarti backend memakai usia_awal rentang produk.
    const usia = ageInput.trim() === "" ? null : parseInt(ageInput, 10);
    const potongan = Number(discInput || 0);
    const harga = Number(stock.harga_jual);

    if (!Number.isInteger(qty) || qty < 1) {
      setWarning("Jumlah barang minimal 1 unit.");
      return;
    }

    const alreadyQueued = stagedItems
      .filter((item) => item.id_persediaan === stock.id_persediaan)
      .reduce((sum, item) => sum + item.jumlah, 0);

    if (alreadyQueued + qty > stock.stok_tersedia) {
      setWarning(
        `Stok siap jual ${stock.nama_produk} (Rak ${stock.kode_rak}) hanya ${stock.stok_tersedia} unit.`,
      );
      return;
    }

    if (usia !== null && (!Number.isInteger(usia) || usia < 0)) {
      setWarning("Usia pengguna harus berupa angka 0 atau lebih.");
      return;
    }

    if (usia !== null && !usiaSesuaiRentang(usia, stock.rentang_usia)) {
      setWarning(
        `Usia pengguna ${usia} tahun di luar rentang usia produk (${formatRentangUsia(stock.rentang_usia)}).`,
      );
      return;
    }

    if (Number.isNaN(potongan) || potongan < 0 || potongan > harga) {
      setWarning(
        `Potongan satuan harus di antara Rp0 dan ${formatRupiah(harga)}.`,
      );
      return;
    }

    setStagedItems((prev) => [
      ...prev,
      {
        key: `${stock.id_persediaan}-${Date.now()}-${Math.random()}`,
        id_persediaan: stock.id_persediaan,
        sku: stock.sku,
        nama_produk: stock.nama_produk,
        kode_rak: stock.kode_rak,
        harga_jual: harga,
        jumlah: qty,
        usia_pengguna: usia,
        potongan_per_produk: potongan,
      },
    ]);
    setQtyInput("1");
    setDiscInput("0");
  }

  function removeItem(key) {
    setStagedItems((prev) => prev.filter((item) => item.key !== key));
  }

  async function handleSave(goToPayment) {
    if (submitting) return;
    if (goToPayment && stagedItems.length === 0) {
      setWarning(
        "Tambahkan minimal satu baris barang sebelum lanjut ke pembayaran.",
      );
      return;
    }

    setSubmitting(true);
    setWarning("");
    let createdNota = null;
    try {
      createdNota = await buatNotaDraft({
        id_pelanggan: selectedMember ? selectedMember.id_pelanggan : null,
      });

      let latestNota = createdNota;
      for (const item of stagedItems) {
        latestNota = await tambahBarisNota(latestNota.id_transaksi, {
          id_persediaan: item.id_persediaan,
          jumlah: item.jumlah,
          usia_pengguna: item.usia_pengguna,
          potongan_per_produk: item.potongan_per_produk,
        });
      }

      onNotaSaved(latestNota);
      if (goToPayment) {
        go(`/internal/karyawan/transaksi/${latestNota.id_transaksi}`);
      } else {
        go("/internal/karyawan/transaksi");
      }
    } catch (err) {
      if (createdNota) {
        // Draft sudah terbentuk di DB; simpan dan arahkan ke detail draft agar tidak dobel.
        onNotaSaved(createdNota);
        setWarning(
          `Draft ${createdNota.nomor_nota} (ID #${createdNota.id_transaksi}) dibuat, tetapi salah satu barang ditolak: ${err.message}. Kamu bisa melanjutkannya di halaman detail nota.`,
        );
      } else {
        setWarning(err.message || "Gagal membuat nota draft.");
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="owner-section">
      <div className="owner-header-block">
        <div className="workspace-accent" />
        <p className="eyebrow">KASIR / NOTA BARU</p>
        <h1>Buat nota di toko</h1>
        <p className="muted">
          {locationLabel} · {actorLabel} · Draft
        </p>
      </div>

      <section className="owner-card emp-card-stack">
        <h3>1. Pembeli (opsional)</h3>
        <form
          onSubmit={handleSearchMember}
          className="owner-toolbar"
          style={{ marginBottom: 0 }}
        >
          <div className="owner-field" style={{ maxWidth: "400px" }}>
            <label htmlFor="draft-member">
              Nomor member (M-0001) atau nomor telepon (08...)
            </label>
            <input
              id="draft-member"
              type="text"
              value={memberKeyword}
              placeholder="Contoh: M-0001 atau 081200000001"
              onChange={(e) => {
                setMemberKeyword(e.target.value);
                setMemberError("");
              }}
            />
          </div>
          <button
            type="submit"
            className="button button-outline"
            disabled={memberSearching}
          >
            {memberSearching ? "Mencari..." : "Cari member"}
          </button>
          {selectedMember && (
            <button
              type="button"
              className="button button-outline"
              onClick={() => {
                setSelectedMember(null);
                setMemberKeyword("");
                setMemberError("");
              }}
            >
              Ganti ke Nonmember
            </button>
          )}
        </form>

        {memberError && (
          <div className="login-error-box" role="alert">
            {memberError}
          </div>
        )}

        {selectedMember ? (
          <div className="owner-callout">
            <strong>
              Member: {selectedMember.nama_pelanggan} (
              {selectedMember.nomor_member})
            </strong>
            No. telepon {selectedMember.no_telepon} · Status{" "}
            {selectedMember.status_member} · Saldo{" "}
            {selectedMember.saldo_poin.toLocaleString("id-ID")} poin.
          </div>
        ) : (
          <p className="small muted" style={{ margin: 0 }}>
            Status pembeli: <strong>Nonmember</strong> (
            <code>id_pelanggan = NULL</code>, tidak memakai atau memperoleh
            saldo poin).
          </p>
        )}
      </section>

      <section className="owner-card emp-card-stack">
        <h3>2. Barang di nota (persediaan {locationLabel})</h3>
        <div className="emp-add-grid">
          <div className="owner-field">
            <label htmlFor="draft-search-prod">Cari produk / SKU / rak</label>
            <input
              id="draft-search-prod"
              type="search"
              placeholder="Ketik nama mainan, SKU, atau kode rak"
              value={productQuery}
              onChange={(e) => setProductQuery(e.target.value)}
            />
          </div>
          <div className="owner-field" style={{ maxWidth: "110px" }}>
            <label htmlFor="draft-qty">Jumlah</label>
            <input
              id="draft-qty"
              type="number"
              min="1"
              value={qtyInput}
              onChange={(e) => setQtyInput(e.target.value)}
            />
          </div>
          <div className="owner-field" style={{ maxWidth: "130px" }}>
            <label htmlFor="draft-age">Usia pengguna</label>
            <input
              id="draft-age"
              type="number"
              min="0"
              value={ageInput}
              onChange={(e) => setAgeInput(e.target.value)}
            />
          </div>
          <div className="owner-field" style={{ maxWidth: "160px" }}>
            <label htmlFor="draft-disc">Potongan / unit (Rp)</label>
            <input
              id="draft-disc"
              type="number"
              min="0"
              step="100"
              value={discInput}
              onChange={(e) => setDiscInput(e.target.value)}
            />
          </div>
        </div>

        <div className="emp-search-results">
          {catalogMatches.length === 0 ? (
            <p className="small muted">
              Tidak ada produk dijual dengan stok tersedia di toko ini.
            </p>
          ) : (
            catalogMatches.map((stock) => (
              <div key={stock.id_persediaan} className="emp-search-row">
                <div>
                  <strong>
                    {stock.nama_produk}{" "}
                    <span className="small muted">({stock.sku})</span>
                  </strong>
                  <p className="small muted" style={{ margin: "2px 0 0" }}>
                    Rak {stock.kode_rak} · Siap jual {stock.stok_tersedia} unit
                    · Rentang {formatRentangUsia(stock.rentang_usia)} ·{" "}
                    {formatRupiah(stock.harga_jual)}
                  </p>
                </div>
                <button
                  type="button"
                  className="button button-outline"
                  disabled={stock.stok_tersedia <= 0}
                  onClick={() => addItemFromStock(stock)}
                >
                  + Tambah
                </button>
              </div>
            ))
          )}
        </div>

        {warning && (
          <div className="owner-callout owner-callout-warn" role="alert">
            <strong>Perhatian kasir</strong>
            {warning}
          </div>
        )}

        <div className="emp-item-list">
          {stagedItems.length === 0 ? (
            <p className="muted">
              Belum ada barang dipilih. Draft boleh disimpan kosong lalu
              dilanjutkan nanti.
            </p>
          ) : (
            stagedItems.map((item) => (
              <div key={item.key} className="emp-item-card">
                <div>
                  <strong>
                    {item.nama_produk} ({item.sku})
                  </strong>
                  <p className="small muted" style={{ margin: "4px 0" }}>
                    Rak {item.kode_rak} · Jumlah {item.jumlah} · Usia pengguna{" "}
                    {item.usia_pengguna === null
                      ? "otomatis"
                      : `${item.usia_pengguna} tahun`}
                    {item.potongan_per_produk > 0
                      ? ` · Potongan ${formatRupiah(item.potongan_per_produk)}/unit`
                      : ""}
                  </p>
                  <strong className="emp-price-blue">
                    {formatRupiah(
                      item.jumlah *
                        Math.max(0, item.harga_jual - item.potongan_per_produk),
                    )}
                  </strong>
                </div>
                <button
                  type="button"
                  className="button button-outline emp-remove-btn"
                  onClick={() => removeItem(item.key)}
                >
                  Hapus
                </button>
              </div>
            ))
          )}
        </div>
      </section>

      <div className="owner-actions-row">
        <button
          type="button"
          className="button"
          disabled={submitting}
          onClick={() => handleSave(true)}
        >
          {submitting ? "Membuat nota..." : "Buat nota & lanjut pembayaran"}
        </button>
        <button
          type="button"
          className="button button-outline"
          disabled={submitting}
          onClick={() => handleSave(false)}
        >
          Simpan sebagai draft
        </button>
      </div>
    </div>
  );
}

/* 3. DETAIL NOTA: EDIT DRAFT, PROMO, POIN, BAYAR/FINALISASI, BATALKAN, ATAU BACA NOTA SELESAI */
export function EmployeeTransactionDetailView({
  idTransaksi,
  initialNota,
  storeProducts,
  promos,
  paymentMethods,
  locationLabel,
  onNotaSaved,
  onFinalized,
  go,
}) {
  const [nota, setNota] = useState(initialNota || null);
  const [loading, setLoading] = useState(!initialNota);
  const [loadError, setLoadError] = useState("");
  const [busyAction, setBusyAction] = useState(false);
  const [actionError, setActionError] = useState("");
  const [actionNotice, setActionNotice] = useState("");

  // Edit member pada draft
  const [memberQuery, setMemberQuery] = useState("");

  // Tambah barang baru pada draft
  const [addProdId, setAddProdId] = useState("");
  const [addQty, setAddQty] = useState("1");
  const [addAge, setAddAge] = useState("");
  const [addDisc, setAddDisc] = useState("0");

  // Finalisasi pembayaran & poin
  const [selectedMethodId, setSelectedMethodId] = useState("");
  const [uangDiterima, setUangDiterima] = useState("");
  const [referensi, setReferensi] = useState("");
  const [gunakanPoin, setGunakanPoin] = useState(false);
  const [poinDigunakan, setPoinDigunakan] = useState("0");

  useEffect(() => {
    const idAngka = Number(idTransaksi);
    if (!Number.isInteger(idAngka) || idAngka <= 0) {
      setLoading(false);
      setLoadError("ID transaksi tidak valid.");
      return;
    }

    const controller = new AbortController();
    setLoading(true);
    setLoadError("");
    ambilNota(idAngka, { signal: controller.signal })
      .then((fresh) => {
        setNota(fresh);
        onNotaSaved(fresh);
      })
      .catch((err) => {
        if (err.name === "AbortError") return;
        setLoadError(err.message || "Nota tidak dapat dimuat.");
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [idTransaksi, onNotaSaved]);

  useEffect(() => {
    if (!selectedMethodId && paymentMethods.length > 0) {
      setSelectedMethodId(String(paymentMethods[0].id_metode_pembayaran));
    }
  }, [paymentMethods, selectedMethodId]);

  const poinMaksimal = Number(nota?.ringkasan?.poin_maksimal || 0);
  const bolehPakaiPoin =
    Boolean(nota?.pelanggan) &&
    nota.pelanggan.status_member === "aktif" &&
    poinMaksimal > 0;

  useEffect(() => {
    if (!bolehPakaiPoin) {
      setGunakanPoin(false);
      setPoinDigunakan("0");
    } else if (gunakanPoin && Number(poinDigunakan) > poinMaksimal) {
      setPoinDigunakan(String(poinMaksimal));
    }
  }, [bolehPakaiPoin, poinMaksimal, gunakanPoin, poinDigunakan]);

  if (loading && !nota) {
    return (
      <div className="owner-section">
        <p className="muted">Memuat detail nota #{idTransaksi}...</p>
      </div>
    );
  }

  if (loadError || !nota) {
    return (
      <div className="owner-section">
        <div className="owner-callout staff-callout-danger" role="alert">
          <strong>Nota tidak ditemukan</strong>
          {loadError || "Data nota tidak tersedia."}
        </div>
        <button
          type="button"
          className="button button-outline"
          onClick={() => go("/internal/karyawan/transaksi")}
        >
          Kembali ke daftar nota
        </button>
      </div>
    );
  }

  const isDraft = nota.status_transaksi === "draft";

  /* ==================== TAMPILAN NOTA SELESAI / DIBATALKAN (READ-ONLY) ==================== */
  if (!isDraft) {
    return (
      <div className="owner-section">
        <div className="owner-header-block">
          <div className="workspace-accent" />
          <p className="eyebrow">DETAIL NOTA · ID #{nota.id_transaksi}</p>
          <h1>{nota.nomor_nota}</h1>
          <p className="muted">
            {locationLabel} · {formatWaktu(nota.tanggal_transaksi)}
          </p>
          <div className="owner-badge-row">
            <StatusBadge value={nota.status_transaksi} />
          </div>
        </div>

        <div className="owner-callout">
          <strong>
            {nota.status_transaksi === "selesai"
              ? "Nota sudah dibayar (baca saja)"
              : "Nota dibatalkan"}
          </strong>
          {nota.pelanggan
            ? `${nota.pelanggan.nama_pelanggan} (${nota.pelanggan.nomor_member})`
            : "Nonmember"}
          {nota.pembayaran
            ? ` · ${nota.pembayaran.nama_metode} · Total dibayar ${formatRupiah(nota.pembayaran.jumlah_pembayaran)}${
                nota.pembayaran.referensi_pembayaran
                  ? ` · Ref: ${nota.pembayaran.referensi_pembayaran}`
                  : ""
              }`
            : ""}
        </div>

        <h2 className="workspace-heading">Barang dalam nota</h2>
        <div className="dashboard-table">
          <table>
            <thead>
              <tr>
                <th>No</th>
                <th>Produk</th>
                <th>Usia</th>
                <th>Jumlah</th>
                <th>Harga satuan</th>
                <th>Potongan</th>
                <th>Subtotal</th>
              </tr>
            </thead>
            <tbody>
              {(nota.baris ?? []).map((item) => (
                <tr key={item.no_baris}>
                  <td>{item.no_baris}</td>
                  <td>
                    <strong>{item.nama_produk}</strong>
                    <div className="small muted">{item.sku}</div>
                  </td>
                  <td>{item.usia_pengguna} th</td>
                  <td>{item.jumlah}</td>
                  <td>{formatRupiah(item.harga_satuan)}</td>
                  <td>{formatRupiah(item.potongan_per_produk)}</td>
                  <td>
                    <strong>{formatRupiah(item.subtotal)}</strong>
                  </td>
                </tr>
              ))}
              {(nota.baris ?? []).length === 0 && (
                <tr>
                  <td colSpan={7} className="muted">
                    Tidak ada barang pada nota ini.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {(nota.promo ?? []).length > 0 && (
          <div className="owner-callout">
            <strong>Promo diterapkan</strong>
            {nota.promo
              .map(
                (p) => `${p.nama_promo} (−${formatRupiah(p.nominal_potongan)})`,
              )
              .join(" · ")}
          </div>
        )}

        {nota.ringkasan && (
          <div className="owner-callout">
            <strong>Ringkasan pembayaran</strong>
            Subtotal {formatRupiah(nota.ringkasan.subtotal)} · Potongan barang{" "}
            {formatRupiah(nota.ringkasan.potongan_barang)} · Promo{" "}
            {formatRupiah(nota.ringkasan.potongan_promo)} · Poin{" "}
            {formatRupiah(nota.ringkasan.potongan_poin)} · Total{" "}
            <strong>{formatRupiah(nota.ringkasan.total_bayar)}</strong>
            {nota.ringkasan.perkiraan_poin_diperoleh > 0
              ? ` · Poin diperoleh: +${nota.ringkasan.perkiraan_poin_diperoleh}`
              : ""}
          </div>
        )}

        <div className="owner-actions-row">
          <button
            type="button"
            className="button button-outline"
            onClick={() => go("/internal/karyawan/transaksi")}
          >
            Kembali ke daftar nota
          </button>
        </div>
      </div>
    );
  }

  /* ==================== TAMPILAN DRAFT AKTIF (TERHUBUNG KE API) ==================== */
  const sisaTagihan = Number(nota.ringkasan?.sisa_tagihan || 0);
  const poinPakaiAngka =
    bolehPakaiPoin && gunakanPoin
      ? Math.max(0, Math.min(poinMaksimal, parseInt(poinDigunakan, 10) || 0))
      : 0;
  const previewPotonganPoin = poinPakaiAngka * 100;
  const previewTotalBayar = Math.max(0, sisaTagihan - previewPotonganPoin);
  const previewPoinDiperoleh =
    nota.pelanggan?.status_member === "aktif"
      ? Math.floor(previewTotalBayar / 10000)
      : 0;

  const activeMethod = paymentMethods.find(
    (m) => String(m.id_metode_pembayaran) === String(selectedMethodId),
  );
  const metodeTunai = isTunaiMethod(activeMethod);
  const uangAngka = Number(uangDiterima || 0);
  const kembalianPreview =
    metodeTunai && uangDiterima !== "" && !Number.isNaN(uangAngka)
      ? uangAngka - previewTotalBayar
      : null;

  const appliedPromoIds = new Set((nota.promo ?? []).map((p) => p.id_promo));

  async function runDraftMutation(fn, successMessage) {
    if (busyAction) return;
    setBusyAction(true);
    setActionError("");
    setActionNotice("");
    try {
      const updated = await fn();
      setNota(updated);
      onNotaSaved(updated);
      if (successMessage) setActionNotice(successMessage);
    } catch (err) {
      setActionError(err.message || "Perubahan nota gagal diproses.");
    } finally {
      setBusyAction(false);
    }
  }

  async function handleAttachMember(e) {
    e.preventDefault();
    const kata = memberQuery.trim();
    if (!kata) return;
    await runDraftMutation(async () => {
      const member = await cariMember(kata);
      const updated = await ubahMemberNota(
        nota.id_transaksi,
        member.id_pelanggan,
      );
      setMemberQuery("");
      return updated;
    }, "Member berhasil dipasang pada nota.");
  }

  async function handleDetachMember() {
    await runDraftMutation(
      () => ubahMemberNota(nota.id_transaksi, null),
      "Pembeli diubah menjadi nonmember.",
    );
  }

  async function handleAddLine(e) {
    e.preventDefault();
    const stock = storeProducts.find(
      (p) => String(p.id_persediaan) === String(addProdId),
    );
    if (!stock) {
      setActionError("Pilih produk dari daftar stok toko terlebih dahulu.");
      return;
    }
    const qty = parseInt(addQty, 10);
    const usia = addAge.trim() === "" ? null : parseInt(addAge, 10);
    const disc = Number(addDisc || 0);
    if (!Number.isInteger(qty) || qty < 1) {
      setActionError("Jumlah minimal 1 unit.");
      return;
    }
    if (usia !== null && (!Number.isInteger(usia) || usia < 0)) {
      setActionError("Usia harus berupa angka 0 atau lebih.");
      return;
    }
    if (usia !== null && !usiaSesuaiRentang(usia, stock.rentang_usia)) {
      setActionError(
        `Usia ${usia} tahun tidak sesuai rentang produk (${formatRentangUsia(stock.rentang_usia)}).`,
      );
      return;
    }
    await runDraftMutation(async () => {
      const updated = await tambahBarisNota(nota.id_transaksi, {
        id_persediaan: stock.id_persediaan,
        jumlah: qty,
        usia_pengguna: usia,
        potongan_per_produk: disc,
      });
      setAddQty("1");
      setAddDisc("0");
      return updated;
    }, `Barang ${stock.nama_produk} ditambahkan ke nota.`);
  }

  async function handleStepQty(baris, delta) {
    const nextQty = baris.jumlah + delta;
    if (nextQty <= 0) {
      await runDraftMutation(
        () => hapusBarisNota(nota.id_transaksi, baris.no_baris),
        `Baris ${baris.nama_produk} dihapus.`,
      );
      return;
    }
    await runDraftMutation(
      () =>
        ubahBarisNota(nota.id_transaksi, baris.no_baris, { jumlah: nextQty }),
      "",
    );
  }

  async function handleTogglePromo(idPromo) {
    const isApplied = appliedPromoIds.has(idPromo);
    await runDraftMutation(
      () =>
        isApplied
          ? lepasPromoNota(nota.id_transaksi, idPromo)
          : pasangPromoNota(nota.id_transaksi, idPromo),
      "",
    );
  }

  async function handleFinalize(e) {
    e.preventDefault();
    if (busyAction) return;
    setActionError("");
    setActionNotice("");

    if ((nota.baris ?? []).length === 0) {
      setActionError("Nota belum berisi barang. Tambahkan minimal 1 barang.");
      return;
    }
    if (!selectedMethodId) {
      setActionError("Pilih metode pembayaran.");
      return;
    }
    if (metodeTunai) {
      if (
        uangDiterima === "" ||
        Number.isNaN(uangAngka) ||
        uangAngka < previewTotalBayar
      ) {
        setActionError(
          `Uang diterima untuk Tunai minimal sebesar ${formatRupiah(previewTotalBayar)}.`,
        );
        return;
      }
    } else if (!referensi.trim()) {
      setActionError(
        `Referensi pembayaran wajib diisi untuk metode ${activeMethod?.nama_metode || "non-tunai"}.`,
      );
      return;
    }

    setBusyAction(true);
    try {
      const finalized = await selesaikanNota(nota.id_transaksi, {
        gunakan_poin: bolehPakaiPoin && gunakanPoin && poinPakaiAngka > 0,
        poin_digunakan: bolehPakaiPoin && gunakanPoin ? poinPakaiAngka : 0,
        id_metode_pembayaran: Number(selectedMethodId),
        uang_diterima: metodeTunai ? uangAngka : null,
        referensi_pembayaran: metodeTunai ? null : referensi.trim(),
      });

      const kembalian = metodeTunai
        ? Math.max(0, uangAngka - Number(finalized.ringkasan?.total_bayar || 0))
        : null;

      await onFinalized(finalized, {
        id_transaksi: finalized.id_transaksi,
        uang_diterima: metodeTunai ? uangAngka : null,
        kembalian,
      });
      go(`/internal/karyawan/transaksi/${finalized.id_transaksi}/selesai`);
    } catch (err) {
      setActionError(err.message || "Gagal menyelesaikan transaksi.");
    } finally {
      setBusyAction(false);
    }
  }

  async function handleCancelDraft() {
    const ok = window.confirm(
      `Batalkan draft ${nota.nomor_nota}? Draft yang dibatalkan tidak bisa diubah lagi.`,
    );
    if (!ok) return;
    await runDraftMutation(
      () => batalkanNota(nota.id_transaksi),
      "Draft berhasil dibatalkan.",
    );
  }

  return (
    <div className="owner-section">
      <div className="owner-header-block">
        <div className="workspace-accent" />
        <p className="eyebrow">DETAIL NOTA DRAFT · ID #{nota.id_transaksi}</p>
        <h1>{nota.nomor_nota}</h1>
        <p className="muted">
          {locationLabel} · {formatWaktu(nota.tanggal_transaksi)}
        </p>
        <div className="owner-badge-row">
          <StatusBadge value="draft" />
        </div>
      </div>

      {actionError && (
        <div className="login-error-box" role="alert">
          {actionError}
        </div>
      )}
      {actionNotice && (
        <div className="owner-callout owner-callout-success" role="status">
          <strong>Diperbarui</strong>
          {actionNotice}
        </div>
      )}

      {/* Bagian Member */}
      <section className="owner-card emp-card-stack">
        <h3>Pembeli</h3>
        {nota.pelanggan ? (
          <div className="owner-callout">
            <strong>
              Member: {nota.pelanggan.nama_pelanggan} (
              {nota.pelanggan.nomor_member})
            </strong>
            Telepon {nota.pelanggan.no_telepon} · Status{" "}
            {nota.pelanggan.status_member} · Saldo{" "}
            {nota.pelanggan.saldo_poin.toLocaleString("id-ID")} poin · Maks.
            tukar nota ini: {poinMaksimal} poin.
          </div>
        ) : (
          <p className="small muted" style={{ margin: 0 }}>
            Pembeli saat ini: <strong>Nonmember</strong>.
          </p>
        )}

        <form
          onSubmit={handleAttachMember}
          className="owner-toolbar"
          style={{ marginBottom: 0 }}
        >
          <label className="owner-field" style={{ maxWidth: "340px" }}>
            Pasang / ganti member (nomor member atau telepon)
            <input
              type="text"
              placeholder="Contoh: M-0001 atau 081200000001"
              value={memberQuery}
              onChange={(e) => setMemberQuery(e.target.value)}
            />
          </label>
          <button
            type="submit"
            className="button button-outline"
            disabled={busyAction}
          >
            Pasang member
          </button>
          {nota.pelanggan && (
            <button
              type="button"
              className="button button-outline"
              disabled={busyAction}
              onClick={handleDetachMember}
            >
              Lepas member
            </button>
          )}
        </form>
      </section>

      {/* Daftar Barang + Tambah Barang */}
      <section className="owner-card emp-card-stack">
        <h3>Barang dalam nota</h3>
        <div className="dashboard-table">
          <table>
            <thead>
              <tr>
                <th>No</th>
                <th>Produk</th>
                <th>Usia</th>
                <th>Jumlah</th>
                <th>Harga</th>
                <th>Potongan</th>
                <th>Subtotal</th>
                <th>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {(nota.baris ?? []).map((item) => (
                <tr key={item.no_baris}>
                  <td>{item.no_baris}</td>
                  <td>
                    <strong>{item.nama_produk}</strong>
                    <div className="small muted">{item.sku}</div>
                  </td>
                  <td>{item.usia_pengguna} th</td>
                  <td>
                    <div className="owner-actions-row" style={{ margin: 0 }}>
                      <button
                        type="button"
                        className="button button-outline"
                        disabled={busyAction}
                        onClick={() => handleStepQty(item, -1)}
                      >
                        −
                      </button>
                      <strong>{item.jumlah}</strong>
                      <button
                        type="button"
                        className="button button-outline"
                        disabled={busyAction}
                        onClick={() => handleStepQty(item, 1)}
                      >
                        +
                      </button>
                    </div>
                  </td>
                  <td>{formatRupiah(item.harga_satuan)}</td>
                  <td>{formatRupiah(item.potongan_per_produk)}</td>
                  <td>
                    <strong>{formatRupiah(item.subtotal)}</strong>
                  </td>
                  <td>
                    <button
                      type="button"
                      className="button button-outline"
                      disabled={busyAction}
                      onClick={() => handleStepQty(item, -item.jumlah)}
                    >
                      Hapus
                    </button>
                  </td>
                </tr>
              ))}
              {(nota.baris ?? []).length === 0 && (
                <tr>
                  <td colSpan={8} className="muted">
                    Nota belum berisi barang.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <form onSubmit={handleAddLine} className="emp-add-grid">
          <label className="owner-field">
            Tambah produk dari stok toko
            <select
              value={addProdId}
              onChange={(e) => setAddProdId(e.target.value)}
            >
              <option value="">Pilih produk & rak</option>
              {storeProducts.map((p) => (
                <option key={p.id_persediaan} value={p.id_persediaan}>
                  {p.sku} · {p.nama_produk} (Rak {p.kode_rak}, stok{" "}
                  {p.stok_tersedia}, {formatRentangUsia(p.rentang_usia)})
                </option>
              ))}
            </select>
          </label>
          <label className="owner-field" style={{ maxWidth: "100px" }}>
            Jumlah
            <input
              type="number"
              min="1"
              value={addQty}
              onChange={(e) => setAddQty(e.target.value)}
            />
          </label>
          <label className="owner-field" style={{ maxWidth: "120px" }}>
            Usia (th)
            <input
              type="number"
              min="0"
              value={addAge}
              onChange={(e) => setAddAge(e.target.value)}
            />
          </label>
          <label className="owner-field" style={{ maxWidth: "150px" }}>
            Potongan/unit
            <input
              type="number"
              min="0"
              step="100"
              value={addDisc}
              onChange={(e) => setAddDisc(e.target.value)}
            />
          </label>
          <div style={{ alignSelf: "end" }}>
            <button
              type="submit"
              className="button button-outline"
              disabled={busyAction}
            >
              + Tambah barang
            </button>
          </div>
        </form>
      </section>

      {/* Promo, Poin, & Finalisasi */}
      <form className="owner-card emp-card-stack" onSubmit={handleFinalize}>
        <h3>Promo, poin, dan pembayaran</h3>

        <div className="emp-promo-box">
          <strong>Promo nota · {(nota.promo ?? []).length} diterapkan</strong>
          <div className="emp-promo-list">
            {promos.map((promo) => {
              const checked = appliedPromoIds.has(promo.id_promo);
              const nominalText =
                promo.jenis_diskon === "persen"
                  ? `−${Number(promo.nilai_diskon)}%`
                  : `−${formatRupiah(promo.nilai_diskon)}`;
              return (
                <label key={promo.id_promo} className="emp-promo-check">
                  <input
                    type="checkbox"
                    checked={checked}
                    disabled={busyAction}
                    onChange={() => handleTogglePromo(promo.id_promo)}
                  />
                  <span>
                    {promo.nama_promo} <strong>{nominalText}</strong>
                  </span>
                </label>
              );
            })}
            {promos.length === 0 && (
              <p className="small muted">Tidak ada promo aktif di database.</p>
            )}
          </div>
        </div>

        <div className="owner-callout">
          <strong>Konfirmasi poin pelanggan (1 poin = Rp100)</strong>
          {bolehPakaiPoin ? (
            <div className="owner-form-grid" style={{ marginTop: "8px" }}>
              <label className="owner-field">
                Keputusan poin
                <select
                  value={gunakanPoin ? "gunakan" : "tidak_gunakan"}
                  onChange={(e) => {
                    const use = e.target.value === "gunakan";
                    setGunakanPoin(use);
                    setPoinDigunakan(use ? String(poinMaksimal) : "0");
                  }}
                >
                  <option value="tidak_gunakan">Tidak menggunakan poin</option>
                  <option value="gunakan">
                    Gunakan poin (maks. {poinMaksimal} poin)
                  </option>
                </select>
              </label>
              {gunakanPoin && (
                <label className="owner-field">
                  Jumlah poin digunakan (1–{poinMaksimal})
                  <input
                    type="number"
                    min="1"
                    max={poinMaksimal}
                    value={poinDigunakan}
                    onChange={(e) => setPoinDigunakan(e.target.value)}
                  />
                </label>
              )}
            </div>
          ) : (
            <p style={{ margin: "4px 0 0" }}>
              {nota.pelanggan
                ? nota.pelanggan.status_member !== "aktif"
                  ? "Member berstatus nonaktif: poin tidak berlaku."
                  : "Saldo poin 0 atau sisa tagihan kurang dari Rp100: tidak ada poin yang bisa ditukar."
                : "Pembeli nonmember: status poin tidak berlaku."}
            </p>
          )}
        </div>

        <div className="owner-form-grid">
          <label className="owner-field">
            Metode pembayaran
            <select
              value={selectedMethodId}
              onChange={(e) => {
                setSelectedMethodId(e.target.value);
                setActionError("");
              }}
              required
            >
              {paymentMethods.map((m) => (
                <option
                  key={m.id_metode_pembayaran}
                  value={m.id_metode_pembayaran}
                >
                  {m.nama_metode}
                </option>
              ))}
            </select>
          </label>

          {metodeTunai ? (
            <label className="owner-field">
              Uang diterima (Rp) — wajib untuk Tunai
              <input
                type="number"
                min={previewTotalBayar}
                step="0.01"
                placeholder={`Minimal ${previewTotalBayar}`}
                value={uangDiterima}
                onChange={(e) => {
                  setUangDiterima(e.target.value);
                  setActionError("");
                }}
                required
              />
              {kembalianPreview !== null && (
                <span className="small muted">
                  {kembalianPreview >= 0
                    ? `Kembalian: ${formatRupiah(kembalianPreview)}`
                    : `Kurang ${formatRupiah(Math.abs(kembalianPreview))}`}
                </span>
              )}
            </label>
          ) : (
            <label className="owner-field">
              Referensi pembayaran — wajib untuk non-Tunai
              <input
                type="text"
                maxLength={100}
                placeholder="Contoh: QRIS-20261129-001"
                value={referensi}
                onChange={(e) => {
                  setReferensi(e.target.value);
                  setActionError("");
                }}
                required
              />
            </label>
          )}
        </div>

        <div className="emp-total-bar">
          <div>
            <strong>Total pembayaran</strong>
            <p className="small muted" style={{ margin: "2px 0 0" }}>
              Subtotal {formatRupiah(nota.ringkasan?.subtotal)} − Potongan
              barang {formatRupiah(nota.ringkasan?.potongan_barang)} − Promo{" "}
              {formatRupiah(nota.ringkasan?.potongan_promo)} − Poin{" "}
              {formatRupiah(previewPotonganPoin)}
              {previewPoinDiperoleh > 0
                ? ` · Perkiraan poin diperoleh: +${previewPoinDiperoleh}`
                : ""}
            </p>
          </div>
          <strong className="emp-total-value">
            {formatRupiah(previewTotalBayar)}
          </strong>
        </div>

        <div className="owner-actions-row">
          <button
            type="submit"
            className="button"
            disabled={busyAction || (nota.baris ?? []).length === 0}
          >
            {busyAction ? "Memproses..." : "Selesaikan transaksi"}
          </button>
          <button
            type="button"
            className="button button-outline"
            disabled={busyAction}
            onClick={handleCancelDraft}
          >
            Batalkan draft
          </button>
          <button
            type="button"
            className="button button-outline"
            disabled={busyAction}
            onClick={() => go("/internal/karyawan/transaksi")}
          >
            Kembali ke daftar nota
          </button>
        </div>
      </form>
    </div>
  );
}

/* 4. TRANSAKSI SELESAI */
export function EmployeeTransactionSuccessView({
  idTransaksi,
  initialNota,
  paymentMeta,
  go,
}) {
  const [nota, setNota] = useState(initialNota || null);

  useEffect(() => {
    if (nota) return;
    const idAngka = Number(idTransaksi);
    if (!Number.isInteger(idAngka) || idAngka <= 0) return;
    ambilNota(idAngka)
      .then((fresh) => setNota(fresh))
      .catch(() => {});
  }, [idTransaksi, nota]);

  if (!nota) {
    return (
      <div className="owner-section">
        <h1>Nota tidak ditemukan</h1>
        <button
          type="button"
          className="button"
          onClick={() => go("/internal/karyawan/transaksi")}
        >
          Kembali ke daftar nota
        </button>
      </div>
    );
  }

  const showChange =
    paymentMeta &&
    paymentMeta.id_transaksi === nota.id_transaksi &&
    paymentMeta.kembalian !== null;

  return (
    <div className="owner-section">
      <div className="owner-header-block">
        <div className="workspace-accent" />
        <p className="eyebrow">TRANSAKSI SELESAI</p>
        <h1>Nota berhasil diselesaikan.</h1>
        <p className="muted">
          {nota.nomor_nota} · ID #{nota.id_transaksi} ·{" "}
          {formatWaktu(
            nota.pembayaran?.tanggal_pembayaran || nota.tanggal_transaksi,
          )}
        </p>
        <div className="owner-badge-row">
          <StatusBadge value="selesai" />
        </div>
      </div>

      <section className="owner-card emp-summary-card">
        <div className="emp-summary-row">
          <span className="muted">Pembeli</span>
          <strong>
            {nota.pelanggan
              ? `${nota.pelanggan.nama_pelanggan} (${nota.pelanggan.nomor_member})`
              : "Nonmember"}
          </strong>
        </div>
        <div className="emp-summary-row">
          <span className="muted">Metode pembayaran</span>
          <strong>
            {nota.pembayaran?.nama_metode || "—"}
            {nota.pembayaran?.referensi_pembayaran
              ? ` · Ref: ${nota.pembayaran.referensi_pembayaran}`
              : ""}
          </strong>
        </div>
        <div className="emp-summary-row">
          <span className="muted">Ringkasan potongan</span>
          <span>
            Subtotal {formatRupiah(nota.ringkasan?.subtotal)} · Barang −
            {formatRupiah(nota.ringkasan?.potongan_barang)} · Promo −
            {formatRupiah(nota.ringkasan?.potongan_promo)} · Poin −
            {formatRupiah(nota.ringkasan?.potongan_poin)}
          </span>
        </div>
        <div className="emp-summary-row emp-summary-total">
          <strong>Total pembayaran</strong>
          <strong className="emp-total-value">
            {formatRupiah(
              nota.pembayaran?.jumlah_pembayaran ?? nota.ringkasan?.total_bayar,
            )}
          </strong>
        </div>
        {showChange && (
          <div className="emp-summary-row">
            <span className="muted">Uang diterima / Kembalian</span>
            <strong>
              {formatRupiah(paymentMeta.uang_diterima)} / Kembalian{" "}
              {formatRupiah(paymentMeta.kembalian)}
            </strong>
          </div>
        )}
        {nota.ringkasan?.perkiraan_poin_diperoleh > 0 && (
          <div className="emp-summary-row">
            <span className="muted">Poin diperoleh</span>
            <strong>+{nota.ringkasan.perkiraan_poin_diperoleh} poin</strong>
          </div>
        )}
        <p className="small muted" style={{ margin: "8px 0 0" }}>
          Stok persediaan dan saldo poin member telah diperbarui di database.
        </p>
      </section>

      <div className="owner-actions-row">
        <button
          type="button"
          className="button"
          onClick={() => go("/internal/karyawan/transaksi/baru")}
        >
          + Buat nota baru
        </button>
        <button
          type="button"
          className="button button-outline"
          onClick={() =>
            go(`/internal/karyawan/transaksi/${nota.id_transaksi}`)
          }
        >
          Lihat detail nota
        </button>
        <button
          type="button"
          className="button button-outline"
          onClick={() => go("/internal/karyawan/transaksi")}
        >
          Kembali ke daftar nota
        </button>
      </div>
    </div>
  );
}

/* 5. PELANGGAN / MEMBER (No. 10 -> GET/POST /api/internal/member & /cari) */
export function EmployeeCustomersView({
  customers,
  totalCustomers,
  onMemberCreated,
}) {
  const [query, setQuery] = useState("");
  const [apiSearchResult, setApiSearchResult] = useState(null);
  const [searchError, setSearchError] = useState("");
  const [searching, setSearching] = useState(false);

  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({
    nama_pelanggan: "",
    no_telepon: "",
    tanggal_lahir: "",
  });
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");
  const [notice, setNotice] = useState("");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const qDigits = normalizePhone(query);
    if (!q) return customers;
    return customers.filter(
      (c) =>
        c.nomor_member.toLowerCase().includes(q) ||
        c.nama_pelanggan.toLowerCase().includes(q) ||
        (qDigits.length > 0 && c.no_telepon.includes(qDigits)),
    );
  }, [customers, query]);

  async function handleExactLookup(e) {
    e.preventDefault();
    const kata = query.trim();
    if (!kata) {
      setApiSearchResult(null);
      setSearchError("");
      return;
    }
    setSearching(true);
    setSearchError("");
    setApiSearchResult(null);
    try {
      const found = await cariMember(kata);
      setApiSearchResult(found);
    } catch (err) {
      setSearchError(err.message || "Member tidak ditemukan.");
    } finally {
      setSearching(false);
    }
  }

  async function handleRegister(e) {
    e.preventDefault();
    if (saving) return;
    setSaving(true);
    setFormError("");
    setNotice("");
    try {
      const created = await tambahMember(form);
      onMemberCreated(created);
      setShowAdd(false);
      setForm({ nama_pelanggan: "", no_telepon: "", tanggal_lahir: "" });
      setNotice(
        `Member ${created.nama_pelanggan} terdaftar dengan nomor ${created.nomor_member}.`,
      );
    } catch (err) {
      setFormError(err.message || "Gagal mendaftarkan member baru.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="owner-section">
      <div className="owner-header-block">
        <div className="workspace-accent" />
        <p className="eyebrow">PELANGGAN / MEMBER</p>
        <h1>Daftar dan pencarian member.</h1>
        <p className="muted">
          Tercatat {totalCustomers} member di database. Cari lewat nomor member
          atau nomor telepon (08...).
        </p>
      </div>

      {notice && (
        <div className="owner-callout owner-callout-success" role="status">
          <strong>Member terdaftar</strong>
          {notice}
        </div>
      )}

      {showAdd && (
        <form className="owner-card" onSubmit={handleRegister}>
          <h2 className="workspace-heading" style={{ marginTop: 0 }}>
            Daftarkan member baru
          </h2>
          <div className="owner-form-grid">
            <label className="owner-field">
              Nama pelanggan
              <input
                type="text"
                maxLength={100}
                placeholder="Contoh: Komang Ayu Lestari"
                value={form.nama_pelanggan}
                onChange={(e) =>
                  setForm((p) => ({ ...p, nama_pelanggan: e.target.value }))
                }
                required
              />
            </label>
            <label className="owner-field">
              Nomor telepon (awalan 08, 10–13 digit)
              <input
                type="tel"
                maxLength={20}
                placeholder="Contoh: 081277778888"
                value={form.no_telepon}
                onChange={(e) =>
                  setForm((p) => ({ ...p, no_telepon: e.target.value }))
                }
                required
              />
            </label>
            <label className="owner-field">
              Tanggal lahir (opsional)
              <input
                type="date"
                value={form.tanggal_lahir}
                onChange={(e) =>
                  setForm((p) => ({ ...p, tanggal_lahir: e.target.value }))
                }
              />
            </label>
          </div>
          {formError && (
            <div
              className="login-error-box"
              role="alert"
              style={{ marginTop: "12px" }}
            >
              {formError}
            </div>
          )}
          <div className="owner-actions-row" style={{ marginTop: "16px" }}>
            <button type="submit" className="button" disabled={saving}>
              {saving ? "Mendaftarkan..." : "Simpan member"}
            </button>
            <button
              type="button"
              className="button button-outline"
              disabled={saving}
              onClick={() => {
                setShowAdd(false);
                setFormError("");
              }}
            >
              Batal
            </button>
          </div>
        </form>
      )}

      <form className="owner-toolbar" onSubmit={handleExactLookup}>
        <div className="owner-field" style={{ maxWidth: "420px" }}>
          <label htmlFor="emp-search-customer">Cari pelanggan</label>
          <input
            id="emp-search-customer"
            type="search"
            placeholder="Nomor member (M-0001), nama, atau telepon (08...)"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setSearchError("");
              setApiSearchResult(null);
            }}
          />
        </div>
        <button
          type="submit"
          className="button button-outline"
          disabled={searching}
        >
          {searching ? "Mencari..." : "Cari di server"}
        </button>
        <button
          type="button"
          className="button"
          onClick={() => {
            setShowAdd((prev) => !prev);
            setNotice("");
            setFormError("");
          }}
        >
          {showAdd ? "Tutup form" : "+ Daftar member"}
        </button>
      </form>

      {searchError && (
        <div className="owner-callout owner-callout-warn" role="status">
          <strong>Pencarian server</strong>
          {searchError}
        </div>
      )}

      {apiSearchResult && (
        <div className="owner-callout owner-callout-success" role="status">
          <strong>
            Ditemukan: {apiSearchResult.nama_pelanggan} (
            {apiSearchResult.nomor_member})
          </strong>
          Telepon {apiSearchResult.no_telepon} · Status{" "}
          {apiSearchResult.status_member} · Saldo{" "}
          {apiSearchResult.saldo_poin.toLocaleString("id-ID")} poin.
        </div>
      )}

      <div className="dashboard-table">
        <table>
          <thead>
            <tr>
              <th>Nomor member</th>
              <th>Nama</th>
              <th>No. telepon</th>
              <th>Tgl daftar</th>
              <th>Status</th>
              <th>Saldo poin</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={6} className="muted">
                  Member tidak ditemukan. Pembelian nonmember tetap dapat
                  diproses tanpa mendaftarkan member.
                </td>
              </tr>
            ) : (
              filtered.map((c) => (
                <tr key={c.id_pelanggan}>
                  <td>
                    <strong>{c.nomor_member}</strong>
                  </td>
                  <td>{c.nama_pelanggan}</td>
                  <td>{c.no_telepon}</td>
                  <td>{c.tanggal_daftar}</td>
                  <td>
                    <StatusBadge value={c.status_member} />
                  </td>
                  <td>
                    <strong>{c.saldo_poin.toLocaleString("id-ID")}</strong>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <div className="dashboard-mobile-cards">
        {filtered.map((c) => (
          <article key={c.id_pelanggan}>
            <h3>{c.nama_pelanggan}</h3>
            <p>Nomor member: {c.nomor_member}</p>
            <p>No. telepon: {c.no_telepon}</p>
            <p>
              Status: <StatusBadge value={c.status_member} />
            </p>
            <p>Saldo poin: {c.saldo_poin.toLocaleString("id-ID")}</p>
          </article>
        ))}
      </div>

      <div className="owner-callout">
        <strong>Pembeli dan pengguna mainan bisa berbeda</strong>
        Tanggal lahir member digunakan untuk profil. Usia pengguna dicatat pada
        setiap baris produk di nota.
      </div>
    </div>
  );
}

/* 6. STOK TOKO LAIN (DATA NYATA DARI /api/publik/lokasi & /api/publik/produk/{id}) */
export function EmployeeOtherStoresStockView() {
  const [stores, setStores] = useState([]);
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");
  const [query, setQuery] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setErrorMsg("");

    Promise.all([
      ambilJson("/api/publik/lokasi", { signal: controller.signal }),
      ambilJson("/api/publik/produk", { signal: controller.signal }),
    ])
      .then(async ([lokasiList, produkList]) => {
        setStores(lokasiList);
        const detailList = await Promise.all(
          produkList.map((prod) =>
            ambilJson(`/api/publik/produk/${prod.id_produk}`, {
              signal: controller.signal,
            }).catch(() => ({ ...prod, stok_per_toko: [] })),
          ),
        );
        setRows(detailList);
      })
      .catch((err) => {
        if (err.name === "AbortError") return;
        setErrorMsg(err.message || "Gagal memuat stok toko aktif.");
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, []);

  const keyword = query.trim().toLowerCase();
  const filtered = rows.filter((row) =>
    `${row.nama_produk} ${row.sku} ${row.nama_kategori}`
      .toLowerCase()
      .includes(keyword),
  );

  function stokDiToko(produk, idLokasi) {
    const found = (produk.stok_per_toko ?? []).find(
      (s) => s.id_lokasi === idLokasi,
    );
    return found ? Number(found.stok_tersedia || 0) : 0;
  }

  return (
    <div className="owner-section">
      <div className="owner-header-block">
        <div className="workspace-accent" />
        <p className="eyebrow">STOK TOKO LAIN</p>
        <h1>Cek ketersediaan di cabang aktif lain.</h1>
        <p className="muted">
          Data stok siap jual langsung dari toko aktif (tidak mencampur stok
          gudang).
        </p>
      </div>

      <div className="owner-toolbar">
        <div className="owner-field" style={{ maxWidth: "420px" }}>
          <label htmlFor="emp-search-stock">Cari mainan atau SKU</label>
          <input
            id="emp-search-stock"
            type="search"
            placeholder="Contoh: Gundam, LEGO, GP-078"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
      </div>

      {errorMsg && (
        <div className="owner-callout staff-callout-danger" role="alert">
          <strong>Gagal memuat stok cabang</strong>
          {errorMsg}
        </div>
      )}

      {loading ? (
        <p className="muted">Memuat stok produk per cabang aktif...</p>
      ) : (
        <>
          <div className="dashboard-table">
            <table>
              <thead>
                <tr>
                  <th>Produk</th>
                  <th>SKU</th>
                  <th>Rentang usia</th>
                  {stores.map((toko) => (
                    <th key={toko.id_lokasi}>{toko.nama_lokasi}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered.map((row) => (
                  <tr key={row.id_produk}>
                    <td>
                      <strong>{row.nama_produk}</strong>
                      <div className="small muted">{row.nama_kategori}</div>
                    </td>
                    <td>{row.sku}</td>
                    <td>{formatRentangUsia(row.rentang_usia)}</td>
                    {stores.map((toko) => {
                      const qty = stokDiToko(row, toko.id_lokasi);
                      return (
                        <td key={toko.id_lokasi}>
                          <span
                            className={`status status-${qty > 0 ? "success" : "danger"}`}
                          >
                            {qty > 0 ? `${qty} unit` : "Habis"}
                          </span>
                        </td>
                      );
                    })}
                  </tr>
                ))}
                {filtered.length === 0 && (
                  <tr>
                    <td colSpan={3 + stores.length} className="muted">
                      Tidak ada produk yang cocok.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          <div className="dashboard-mobile-cards">
            {filtered.map((row) => (
              <article key={row.id_produk}>
                <h3>{row.nama_produk}</h3>
                <p>
                  SKU: {row.sku} · {formatRentangUsia(row.rentang_usia)}
                </p>
                {stores.map((toko) => {
                  const qty = stokDiToko(row, toko.id_lokasi);
                  return (
                    <p key={toko.id_lokasi}>
                      {toko.nama_lokasi}: {qty > 0 ? `${qty} unit` : "Habis"}
                    </p>
                  );
                })}
              </article>
            ))}
          </div>
        </>
      )}

      <div className="owner-callout">
        <strong>Transaksi lintas toko tetap dibatasi</strong>
        Tampilan ini hanya untuk membantu mengarahkan pelanggan ke cabang lain.
        Nota kasir tetap hanya memakai persediaan toko penempatanmu.
      </div>
    </div>
  );
}
