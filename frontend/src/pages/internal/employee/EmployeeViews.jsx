import { useMemo, useState } from "react";

export function formatRupiah(amount) {
  const safe = Number.isFinite(Number(amount)) ? Number(amount) : 0;
  return `Rp${Math.max(0, Math.round(safe)).toLocaleString("id-ID")}`;
}

// Menyamakan aturan normalisasi telepon di backend (app/core/telepon.py)
export function normalizePhone(raw) {
  const digits = String(raw || "").replace(/[^0-9]/g, "");
  if (digits.startsWith("62")) return `0${digits.slice(2)}`;
  return digits;
}

function StatusBadge({ value }) {
  const tone =
    value === "Selesai" || value === "Aktif" || value === "Cukup"
      ? "success"
      : value === "Dibatalkan" || value === "Habis"
        ? "danger"
        : "warning";
  return <span className={`status status-${tone}`}>{value}</span>;
}

export const STORE_INVENTORY_DENPASAR = [
  {
    id_persediaan: 101,
    sku: "DUM-KS-001",
    nama_produk: "RG RX-78-2 Gundam",
    nama_pendek: "Gundam RX-78-2",
    kode_rak: "A01",
    harga_jual: 200000,
    stok_total: 10,
    stok_disisihkan: 2,
    usia_awal: 14,
    usia_akhir: null,
  },
  {
    id_persediaan: 102,
    sku: "DUM-KS-001",
    nama_produk: "RG RX-78-2 Gundam",
    nama_pendek: "Gundam RX-78-2",
    kode_rak: "A02",
    harga_jual: 200000,
    stok_total: 2,
    stok_disisihkan: 1,
    usia_awal: 14,
    usia_akhir: null,
  },
  {
    id_persediaan: 103,
    sku: "DUM-KS-003",
    nama_produk: "Winnie the Pooh",
    nama_pendek: "Winnie the Pooh",
    kode_rak: "F01",
    harga_jual: 150000,
    stok_total: 2,
    stok_disisihkan: 0,
    usia_awal: 3,
    usia_akhir: null,
  },
  {
    id_persediaan: 104,
    sku: "DUM-KS-005",
    nama_produk: "Hot Wheels",
    nama_pendek: "Hot Wheels",
    kode_rak: "C01",
    harga_jual: 50000,
    stok_total: 12,
    stok_disisihkan: 2,
    usia_awal: 3,
    usia_akhir: null,
  },
  {
    id_persediaan: 105,
    sku: "DUM-KS-004",
    nama_produk: "NERF Spirit Blades",
    nama_pendek: "NERF Spirit Blades",
    kode_rak: "E01",
    harga_jual: 150000,
    stok_total: 3,
    stok_disisihkan: 1,
    usia_awal: 8,
    usia_akhir: null,
  },
];

export const AVAILABLE_PROMOS = [
  { id_promo: 1, nama_promo: "Promo Hari Raya", jenis_diskon: "nominal", nilai_diskon: 25000 },
  { id_promo: 2, nama_promo: "Promo Member", jenis_diskon: "nominal", nilai_diskon: 10000 },
  { id_promo: 3, nama_promo: "Promo Ultah", jenis_diskon: "persen", nilai_diskon: 10 },
];

export const PAYMENT_METHODS = [
  { id_metode_pembayaran: 1, nama_metode: "QRIS" },
  { id_metode_pembayaran: 2, nama_metode: "Tunai" },
  { id_metode_pembayaran: 3, nama_metode: "Transfer Bank" },
];

export const INITIAL_CUSTOMERS = [
  {
    id_pelanggan: 1,
    nomor_member: "MBR-DEMO-001",
    kode_singkat: "MB-001",
    nama_pelanggan: "Budi",
    no_telepon: "081234567890",
    tanggal_lahir: "1992-05-14",
    status_member: "aktif",
    transaksi_lokasi: 2,
    saldo_poin: 1500,
  },
  {
    id_pelanggan: 2,
    nomor_member: "MBR-DEMO-002",
    kode_singkat: "MB-002",
    nama_pelanggan: "Bima",
    no_telepon: "081987654321",
    tanggal_lahir: "1995-08-21",
    status_member: "aktif",
    transaksi_lokasi: 1,
    saldo_poin: 300,
  },
  {
    id_pelanggan: 3,
    nomor_member: "MBR-DEMO-003",
    kode_singkat: "MB-003",
    nama_pelanggan: "Citra",
    no_telepon: "082111223344",
    tanggal_lahir: null,
    status_member: "aktif",
    transaksi_lokasi: 0,
    saldo_poin: 0,
  },
];

export const INITIAL_TRANSACTIONS = [
  {
    nomor_nota: "TRX-DEMO-002",
    tanggal: "30 Oktober 2026",
    toko: "Kidz Station Denpasar",
    id_pelanggan: 1,
    pembeli: "Budi",
    memberKode: "MB-001",
    saldo_poin_sebelum: 1500,
    status: "Draft",
    created_by: "Sari",
    created_role: "Kasir Denpasar",
    created_at: "10.05",
    updated_by: "Rani",
    updated_role: "Kasir Denpasar",
    updated_at: "10.22",
    metode_pembayaran: "QRIS",
    referensi_pembayaran: "DEMO-QRIS-002",
    status_penggunaan_poin: "tidak_gunakan",
    potongan_poin: 0,
    poin_digunakan: 0,
    promos: [
      { id_promo: 1, nama_promo: "Promo Hari Raya", nominal_potongan: 25000 },
      { id_promo: 2, nama_promo: "Promo Member", nominal_potongan: 10000 },
    ],
    items: [
      {
        no_baris: 1,
        id_persediaan: 101,
        nama_produk: "RG RX-78-2 Gundam",
        kode_rak: "A01",
        jumlah: 1,
        usia_pengguna: 15,
        harga_satuan: 200000,
        potongan_per_produk: 0,
      },
      {
        no_baris: 2,
        id_persediaan: 103,
        nama_produk: "Winnie the Pooh",
        kode_rak: "F01",
        jumlah: 1,
        usia_pengguna: 6,
        harga_satuan: 150000,
        potongan_per_produk: 0,
      },
    ],
  },
  {
    nomor_nota: "TRX-DEMO-001",
    tanggal: "30 Oktober 2026",
    toko: "Kidz Station Denpasar",
    id_pelanggan: 1,
    pembeli: "Budi",
    memberKode: "MB-001",
    saldo_poin_sebelum: 1500,
    status: "Selesai",
    created_by: "Rani",
    created_role: "Kasir Denpasar",
    created_at: "10.15",
    updated_by: "Rani",
    updated_role: "Kasir Denpasar",
    updated_at: "10.18",
    metode_pembayaran: "Tunai",
    referensi_pembayaran: "—",
    status_penggunaan_poin: "tidak_gunakan",
    potongan_poin: 0,
    poin_digunakan: 0,
    promos: [],
    items: [
      {
        no_baris: 1,
        id_persediaan: 101,
        nama_produk: "Gundam RX-78-2",
        kode_rak: "A01",
        jumlah: 1,
        usia_pengguna: 15,
        harga_satuan: 200000,
        potongan_per_produk: 0,
      },
      {
        no_baris: 2,
        id_persediaan: 104,
        nama_produk: "Hot Wheels",
        kode_rak: "C01",
        jumlah: 1,
        usia_pengguna: 5,
        harga_satuan: 50000,
        potongan_per_produk: 0,
      },
    ],
  },
  {
    nomor_nota: "TRX-DEMO-003",
    tanggal: "30 Oktober 2026",
    toko: "Kidz Station Denpasar",
    id_pelanggan: null,
    pembeli: "Nonmember",
    memberKode: null,
    saldo_poin_sebelum: null,
    status: "Draft",
    created_by: "Rani",
    created_role: "Kasir Denpasar",
    created_at: "11.00",
    updated_by: null,
    updated_role: null,
    updated_at: null,
    metode_pembayaran: "Tunai",
    referensi_pembayaran: "",
    status_penggunaan_poin: "tidak_berlaku",
    potongan_poin: 0,
    poin_digunakan: 0,
    promos: [],
    items: [
      {
        no_baris: 1,
        id_persediaan: 105,
        nama_produk: "NERF Spirit Blades",
        kode_rak: "E01",
        jumlah: 1,
        usia_pengguna: 9,
        harga_satuan: 150000,
        potongan_per_produk: 0,
      },
    ],
  },
];

const OTHER_STORE_STOCKS = [
  { sku: "DUM-KS-001", produk: "RG RX-78-2 Gundam", kategori: "Model kit", usia: "14+ tahun", denpasar: 9, kuta: 3 },
  { sku: "DUM-KS-002", produk: "LEGO Classic Creative Brick Box", kategori: "Konstruksi", usia: "4+ tahun", denpasar: 0, kuta: 5 },
  { sku: "DUM-KS-003", produk: "Winnie the Pooh", kategori: "Boneka", usia: "3+ tahun", denpasar: 2, kuta: 0 },
  { sku: "DUM-KS-004", produk: "NERF Spirit Blades", kategori: "Mainan aksi", usia: "8+ tahun", denpasar: 2, kuta: 4 },
  { sku: "DUM-KS-006", produk: "HG Gundam Aerial", kategori: "Model kit", usia: "14+ tahun", denpasar: 0, kuta: 3 },
];

export function computeTransactionTotals(trx) {
  const subtotal = trx.items.reduce(
    (sum, item) =>
      sum +
      Number(item.jumlah) *
        Math.max(0, Number(item.harga_satuan) - Number(item.potongan_per_produk || 0)),
    0,
  );
  const totalPromo = (trx.promos || []).reduce(
    (sum, p) => sum + Number(p.nominal_potongan || 0),
    0,
  );
  const potonganPoin = Number(trx.potongan_poin || 0);
  const totalBayar = Math.max(0, subtotal - totalPromo - potonganPoin);
  return { subtotal, totalPromo, potonganPoin, totalBayar };
}

/* 1. DAFTAR NOTA / MEJA KASIR */
export function EmployeeTransactionsView({ transactions, go }) {
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("Semua");

  const draftCount = transactions.filter((t) => t.status === "Draft").length;
  const doneCount = transactions.filter((t) => t.status === "Selesai").length;
  const memberCount = transactions.filter((t) => t.id_pelanggan !== null).length;

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return transactions.filter((trx) => {
      const matchStatus = statusFilter === "Semua" || trx.status === statusFilter;
      const matchQuery =
        !q ||
        trx.nomor_nota.toLowerCase().includes(q) ||
        trx.pembeli.toLowerCase().includes(q) ||
        trx.created_by.toLowerCase().includes(q);
      return matchStatus && matchQuery;
    });
  }, [transactions, query, statusFilter]);

  const firstDraft = transactions.find((t) => t.status === "Draft");
  const firstDone = transactions.find((t) => t.status === "Selesai");

  return (
    <div className="owner-section">
      <div className="owner-header-block">
        <div className="workspace-accent" />
        <p className="eyebrow">TRANSAKSI TOKO</p>
        <h1>Meja kasir</h1>
        <p className="muted">Buat atau lanjutkan nota di toko tempatmu bertugas.</p>
      </div>

      <div className="metric-grid">
        <section className="metric">
          <p>Nota belum dibayar</p>
          <h2>{draftCount} nota draft</h2>
          <p className="small">Bisa dilanjutkan kasir toko</p>
        </section>
        <section className="metric">
          <p>Transaksi selesai</p>
          <h2>{doneCount + 11} nota</h2>
          <p className="small">30 Oktober 2026</p>
        </section>
        <section className="metric">
          <p>Pembeli member</p>
          <h2>{memberCount + 6} pelanggan</h2>
          <p className="small">Dari transaksi hari ini</p>
        </section>
      </div>

      <div className="owner-toolbar">
        <div className="owner-field">
          <label htmlFor="emp-search-trx">Cari transaksi</label>
          <input
            id="emp-search-trx"
            type="search"
            placeholder="Nomor transaksi atau nama pembeli"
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
            <option value="Draft">Draft</option>
            <option value="Selesai">Selesai</option>
            <option value="Dibatalkan">Dibatalkan</option>
          </select>
        </div>
        <button
          type="button"
          className="button"
          onClick={() => go("/pratinjau/karyawan/transaksi/baru")}
        >
          + Buat nota
        </button>
      </div>

      <div className="dashboard-table">
        <table>
          <thead>
            <tr>
              <th>Nomor</th>
              <th>Pembeli</th>
              <th>Total</th>
              <th>Pembuat nota</th>
              <th>Status</th>
              <th>Aksi</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={6} className="muted">
                  Tidak ada nota yang sesuai pencarian.
                </td>
              </tr>
            ) : (
              filtered.map((trx) => {
                const { subtotal, totalBayar } = computeTransactionTotals(trx);
                const displayTotal = trx.status === "Selesai" ? totalBayar : subtotal;
                return (
                  <tr key={trx.nomor_nota}>
                    <td><strong>{trx.nomor_nota}</strong></td>
                    <td>{trx.pembeli}</td>
                    <td>{formatRupiah(displayTotal)}</td>
                    <td>{trx.created_by}</td>
                    <td><StatusBadge value={trx.status} /></td>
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
              })
            )}
          </tbody>
        </table>
      </div>

      <div className="dashboard-mobile-cards">
        {filtered.map((trx) => {
          const { subtotal, totalBayar } = computeTransactionTotals(trx);
          const displayTotal = trx.status === "Selesai" ? totalBayar : subtotal;
          return (
            <article key={trx.nomor_nota}>
              <h3>{trx.nomor_nota}</h3>
              <p>Pembeli: {trx.pembeli}</p>
              <p>Total: {formatRupiah(displayTotal)}</p>
              <p>Pembuat: {trx.created_by}</p>
              <p><StatusBadge value={trx.status} /></p>
              <button
                type="button"
                className="button button-outline"
                onClick={() => go(`/pratinjau/karyawan/transaksi/${trx.nomor_nota}`)}
              >
                {trx.status === "Draft" ? "Lihat detail" : "Lihat nota selesai"}
              </button>
            </article>
          );
        })}
      </div>

      <div className="owner-actions-row">
        {firstDraft && (
          <button
            type="button"
            className="button"
            onClick={() => go(`/pratinjau/karyawan/transaksi/${firstDraft.nomor_nota}`)}
          >
            Buka {firstDraft.nomor_nota}
          </button>
        )}
        {firstDone && (
          <button
            type="button"
            className="button button-outline"
            onClick={() => go(`/pratinjau/karyawan/transaksi/${firstDone.nomor_nota}`)}
          >
            Lihat nota selesai
          </button>
        )}
      </div>
    </div>
  );
}

/* 2. BUAT NOTA BARU (DRAFT) */
export function EmployeeCreateDraftView({ customers, onCreateDraft, go }) {
  const [memberInput, setMemberInput] = useState("Budi · MB-001");
  const [selectedCustomerId, setSelectedCustomerId] = useState(1);
  const [productQuery, setProductQuery] = useState("");
  const [ageInput, setAgeInput] = useState("15");
  const [qtyInput, setQtyInput] = useState("1");
  const [warning, setWarning] = useState("");
  const [draftItems, setDraftItems] = useState([
    {
      no_baris: 1,
      id_persediaan: 101,
      nama_produk: "Gundam RX-78-2",
      kode_rak: "A01",
      jumlah: 1,
      usia_pengguna: 15,
      harga_satuan: 200000,
      potongan_per_produk: 0,
    },
    {
      no_baris: 2,
      id_persediaan: 103,
      nama_produk: "Winnie the Pooh",
      kode_rak: "F01",
      jumlah: 1,
      usia_pengguna: 6,
      harga_satuan: 150000,
      potongan_per_produk: 0,
    },
  ]);

  const matchedCustomer = useMemo(() => {
    const raw = memberInput.trim();
    if (!raw) return null;
    const digits = normalizePhone(raw);
    return (
      customers.find(
        (c) =>
          c.id_pelanggan === selectedCustomerId &&
          raw.toLowerCase().includes(c.nama_pelanggan.toLowerCase()),
      ) ||
      customers.find(
        (c) =>
          c.nomor_member.toLowerCase() === raw.toLowerCase() ||
          c.kode_singkat.toLowerCase() === raw.toLowerCase() ||
          (digits.length >= 6 && c.no_telepon.includes(digits)) ||
          c.nama_pelanggan.toLowerCase().includes(raw.toLowerCase()),
      ) ||
      null
    );
  }, [memberInput, selectedCustomerId, customers]);

  const catalogMatches = useMemo(() => {
    const q = productQuery.trim().toLowerCase();
    if (!q) return [];
    return STORE_INVENTORY_DENPASAR.filter(
      (item) =>
        item.nama_produk.toLowerCase().includes(q) ||
        item.sku.toLowerCase().includes(q) ||
        item.kode_rak.toLowerCase().includes(q),
    );
  }, [productQuery]);

  function addItemFromStock(stock) {
    setWarning("");
    const siapJual = stock.stok_total - stock.stok_disisihkan;
    const qty = Math.max(1, parseInt(qtyInput, 10) || 1);
    const usia = Math.max(0, parseInt(ageInput, 10) || 0);

    if (qty > siapJual) {
      setWarning(
        `Stok siap jual ${stock.nama_produk} (Rak ${stock.kode_rak}) hanya ${siapJual} unit.`,
      );
      return;
    }

    if (usia < stock.usia_awal || (stock.usia_akhir !== null && usia > stock.usia_akhir)) {
      setWarning(
        `Perhatian: usia pengguna ${usia} tahun berada di luar rentang usia produk (${stock.usia_awal}${stock.usia_akhir ? `–${stock.usia_akhir}` : "+"} tahun).`,
      );
    }

    setDraftItems((prev) => [
      ...prev,
      {
        no_baris: prev.length + 1,
        id_persediaan: stock.id_persediaan,
        nama_produk: stock.nama_pendek,
        kode_rak: stock.kode_rak,
        jumlah: qty,
        usia_pengguna: usia,
        harga_satuan: stock.harga_jual,
        potongan_per_produk: 0,
      },
    ]);
    setProductQuery("");
  }

  function removeItem(noBaris) {
    setDraftItems((prev) =>
      prev
        .filter((item) => item.no_baris !== noBaris)
        .map((item, idx) => ({ ...item, no_baris: idx + 1 })),
    );
  }

  function handleSave(goToPayment) {
    if (goToPayment && draftItems.length === 0) {
      setWarning("Tambahkan minimal satu baris barang sebelum lanjut ke pembayaran (aturan R9).");
      return;
    }
    const createdNota = onCreateDraft({ customer: matchedCustomer, items: draftItems });
    if (goToPayment) go(`/pratinjau/karyawan/transaksi/${createdNota}`);
    else go("/pratinjau/karyawan/transaksi");
  }

  return (
    <div className="owner-section">
      <div className="owner-header-block">
        <div className="workspace-accent" />
        <p className="eyebrow">KASIR / NOTA BARU</p>
        <h1>Buat nota di toko</h1>
        <p className="muted">Kidz Station Denpasar · Kasir Sari · Draft</p>
      </div>

      <section className="owner-card emp-card-stack">
        <h3>Pembeli</h3>
        <div className="owner-field">
          <label htmlFor="draft-member">Nomor member atau nomor telepon (opsional)</label>
          <input
            id="draft-member"
            type="text"
            value={memberInput}
            placeholder="Contoh: MB-001 atau 0812-3456-7890"
            onChange={(e) => {
              setMemberInput(e.target.value);
              setSelectedCustomerId(null);
            }}
          />
          <p className="small muted" style={{ margin: "2px 0 0" }}>
            Biarkan kosong untuk pembelian tanpa member (nonmember memakai{" "}
            <code>id_pelanggan = NULL</code>).
          </p>
        </div>

        <div className="emp-chip-row">
          <button
            type="button"
            className="button button-outline emp-chip-btn"
            onClick={() => {
              setMemberInput("Budi · MB-001");
              setSelectedCustomerId(1);
            }}
          >
            Pilih Budi (MB-001)
          </button>
          <button
            type="button"
            className="button button-outline emp-chip-btn"
            onClick={() => {
              setMemberInput("");
              setSelectedCustomerId(null);
            }}
          >
            Nonmember
          </button>
        </div>

        {matchedCustomer ? (
          <div className="owner-callout">
            <strong>
              Member terdeteksi: {matchedCustomer.nama_pelanggan} ({matchedCustomer.nomor_member})
            </strong>
            No. telepon {matchedCustomer.no_telepon} · Saldo poin{" "}
            {matchedCustomer.saldo_poin.toLocaleString("id-ID")} poin.
          </div>
        ) : (
          <p className="small muted" style={{ margin: 0 }}>
            Status pembeli: <strong>Nonmember</strong> (tidak memakai atau memperoleh saldo poin).
          </p>
        )}
      </section>

      <section className="owner-card emp-card-stack">
        <h3>Barang di nota</h3>
        <div className="emp-add-grid">
          <div className="owner-field">
            <label htmlFor="draft-search-prod">Cari produk (persediaan Denpasar)</label>
            <input
              id="draft-search-prod"
              type="search"
              placeholder="Nama produk, SKU, atau kode rak (contoh: Gundam, A01)"
              value={productQuery}
              onChange={(e) => setProductQuery(e.target.value)}
            />
          </div>
          <div className="owner-field" style={{ maxWidth: "130px" }}>
            <label htmlFor="draft-qty">Jumlah</label>
            <input
              id="draft-qty"
              type="number"
              min="1"
              value={qtyInput}
              onChange={(e) => setQtyInput(e.target.value)}
            />
          </div>
          <div className="owner-field" style={{ maxWidth: "150px" }}>
            <label htmlFor="draft-age">Usia pengguna (th)</label>
            <input
              id="draft-age"
              type="number"
              min="0"
              value={ageInput}
              onChange={(e) => setAgeInput(e.target.value)}
            />
          </div>
        </div>

        {catalogMatches.length > 0 && (
          <div className="emp-search-results">
            {catalogMatches.map((stock) => {
              const siapJual = stock.stok_total - stock.stok_disisihkan;
              return (
                <div key={stock.id_persediaan} className="emp-search-row">
                  <div>
                    <strong>{stock.nama_produk}</strong>
                    <p className="small muted" style={{ margin: "2px 0 0" }}>
                      Rak {stock.kode_rak} · Siap jual {siapJual} unit · Usia {stock.usia_awal}+ tahun ·{" "}
                      {formatRupiah(stock.harga_jual)}
                    </p>
                  </div>
                  <button
                    type="button"
                    className="button button-outline"
                    disabled={siapJual <= 0}
                    onClick={() => addItemFromStock(stock)}
                  >
                    + Tambah
                  </button>
                </div>
              );
            })}
          </div>
        )}

        {warning && (
          <div className="owner-callout owner-callout-warn" role="status">
            <strong>Validasi kasir</strong>
            {warning}
          </div>
        )}

        <div className="emp-item-list">
          {draftItems.length === 0 ? (
            <p className="muted">
              Belum ada barang di nota. Nota draft boleh disimpan kosong, tetapi harus berisi minimal 1
              barang sebelum diselesaikan.
            </p>
          ) : (
            draftItems.map((item) => (
              <div key={item.no_baris} className="emp-item-card">
                <div>
                  <strong>{item.nama_produk}</strong>
                  <p className="small muted" style={{ margin: "4px 0" }}>
                    Rak {item.kode_rak} · Jumlah {item.jumlah} · Usia pengguna {item.usia_pengguna} tahun
                  </p>
                  <strong className="emp-price-blue">
                    {formatRupiah(item.harga_satuan * item.jumlah)}
                  </strong>
                </div>
                <button
                  type="button"
                  className="button button-outline emp-remove-btn"
                  onClick={() => removeItem(item.no_baris)}
                >
                  Hapus
                </button>
              </div>
            ))
          )}
        </div>
      </section>

      <div className="owner-actions-row">
        <button type="button" className="button" onClick={() => handleSave(true)}>
          Lanjut ke pembayaran
        </button>
        <button type="button" className="button button-outline" onClick={() => handleSave(false)}>
          Simpan draft
        </button>
      </div>
    </div>
  );
}

/* 3. DETAIL NOTA: KONFIRMASI DRAFT ATAU NOTA SELESAI (READ-ONLY) */
export function EmployeeTransactionDetailView({ trx, onFinalizeTransaction, go }) {
  const [discounts, setDiscounts] = useState(() =>
    Object.fromEntries(
      (trx?.items || []).map((item) => [item.no_baris, String(item.potongan_per_produk || 0)]),
    ),
  );
  const [selectedPromoIds, setSelectedPromoIds] = useState(() =>
    (trx?.promos || []).map((p) => p.id_promo),
  );
  const [metode, setMetode] = useState(trx?.metode_pembayaran || "QRIS");
  const [referensi, setReferensi] = useState(trx?.referensi_pembayaran || "");
  const [pointDecision, setPointDecision] = useState(
    trx?.id_pelanggan === null ? "tidak_berlaku" : trx?.status_penggunaan_poin || "tidak_gunakan",
  );
  const [errorMsg, setErrorMsg] = useState("");

  if (!trx) {
    return (
      <div className="owner-section">
        <h1>Nota tidak ditemukan</h1>
        <button
          type="button"
          className="button button-outline"
          onClick={() => go("/pratinjau/karyawan/transaksi")}
        >
          Kembali ke daftar nota
        </button>
      </div>
    );
  }

  if (trx.status !== "Draft") {
    const { subtotal, totalPromo, potonganPoin, totalBayar } = computeTransactionTotals(trx);
    return (
      <div className="owner-section">
        <div className="owner-header-block">
          <div className="workspace-accent" />
          <p className="eyebrow">DETAIL NOTA</p>
          <h1>{trx.nomor_nota}</h1>
          <p className="muted">{trx.toko} · {trx.tanggal}</p>
          <div className="owner-badge-row"><StatusBadge value={trx.status} /></div>
        </div>

        <div className="owner-callout">
          <strong>Nota sudah dibayar</strong>
          {trx.pembeli}
          {trx.memberKode ? ` · Member ${trx.memberKode}` : " · Nonmember"} · {trx.metode_pembayaran} ·
          Total dibayar {formatRupiah(totalBayar)}. Rincian nota hanya bisa dilihat.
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
              {trx.items.map((item) => {
                const lineTotal =
                  item.jumlah * Math.max(0, item.harga_satuan - (item.potongan_per_produk || 0));
                return (
                  <tr key={item.no_baris}>
                    <td><strong>{item.nama_produk}</strong></td>
                    <td>{item.kode_rak}</td>
                    <td>{item.jumlah} unit</td>
                    <td>{formatRupiah(item.harga_satuan)}</td>
                    <td>{formatRupiah(lineTotal)}</td>
                    <td>—</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="dashboard-mobile-cards">
          {trx.items.map((item) => {
            const lineTotal =
              item.jumlah * Math.max(0, item.harga_satuan - (item.potongan_per_produk || 0));
            return (
              <article key={item.no_baris}>
                <h3>{item.nama_produk}</h3>
                <p>Rak: {item.kode_rak}</p>
                <p>Jumlah: {item.jumlah} unit</p>
                <p>Harga satuan: {formatRupiah(item.harga_satuan)}</p>
                <p>Subtotal: {formatRupiah(lineTotal)}</p>
              </article>
            );
          })}
        </div>

        <div className="owner-callout">
          <strong>Ringkasan pembayaran</strong>
          Subtotal {formatRupiah(subtotal)} · Promo {formatRupiah(totalPromo)} · Potongan poin{" "}
          {formatRupiah(potonganPoin)} · Total {formatRupiah(totalBayar)}.
        </div>

        <div className="owner-callout">
          <strong>Pencatatan nota</strong>
          Dibuat oleh {trx.created_by}, {trx.created_at}
          {trx.updated_by ? ` · Pembaruan terakhir oleh ${trx.updated_by}, ${trx.updated_at}.` : "."}
        </div>

        <div className="owner-actions-row">
          <button
            type="button"
            className="button button-outline"
            onClick={() => go("/pratinjau/karyawan/transaksi")}
          >
            Kembali ke daftar nota
          </button>
        </div>
      </div>
    );
  }

  const computedItems = trx.items.map((item) => {
    const rawDisc = Math.max(0, Number(discounts[item.no_baris]) || 0);
    return { ...item, potongan_per_produk: Math.min(rawDisc, item.harga_satuan) };
  });

  const subtotalSetelahDiskonBarang = computedItems.reduce(
    (sum, item) => sum + item.jumlah * (item.harga_satuan - item.potongan_per_produk),
    0,
  );

  const activePromos = AVAILABLE_PROMOS.filter((p) => selectedPromoIds.includes(p.id_promo)).map(
    (p) => ({
      id_promo: p.id_promo,
      nama_promo: p.nama_promo,
      nominal_potongan:
        p.jenis_diskon === "persen"
          ? Math.round((subtotalSetelahDiskonBarang * p.nilai_diskon) / 100)
          : p.nilai_diskon,
    }),
  );

  const totalPromo = activePromos.reduce((sum, p) => sum + p.nominal_potongan, 0);
  const sisaSebelumPoin = Math.max(0, subtotalSetelahDiskonBarang - totalPromo);
  const potonganPoin =
    trx.id_pelanggan !== null && pointDecision === "gunakan"
      ? Math.min(sisaSebelumPoin, (trx.saldo_poin_sebelum || 0) * 10)
      : 0;
  const totalPembayaran = Math.max(0, sisaSebelumPoin - potonganPoin);

  function togglePromo(idPromo) {
    setSelectedPromoIds((prev) =>
      prev.includes(idPromo) ? prev.filter((id) => id !== idPromo) : [...prev, idPromo],
    );
  }

  function handleFinalize(e) {
    e.preventDefault();
    setErrorMsg("");
    if (computedItems.length === 0) {
      setErrorMsg("Transaksi selesai memerlukan minimal satu baris barang.");
      return;
    }
    if (pointDecision === "belum_dipilih") {
      setErrorMsg("Konfirmasikan keputusan penggunaan poin sebelum menyelesaikan transaksi.");
      return;
    }
    onFinalizeTransaction(trx.nomor_nota, {
      items: computedItems,
      promos: activePromos,
      metode_pembayaran: metode,
      referensi_pembayaran: referensi.trim() || "—",
      status_penggunaan_poin: pointDecision,
      potongan_poin: potonganPoin,
    });
    go(`/pratinjau/karyawan/transaksi/${trx.nomor_nota}/selesai`);
  }

  return (
    <div className="owner-section">
      <div className="owner-header-block">
        <div className="workspace-accent" />
        <p className="eyebrow">DETAIL NOTA</p>
        <h1>{trx.nomor_nota}</h1>
        <p className="muted">{trx.pembeli} · Denpasar · {trx.tanggal}</p>
        <div className="owner-badge-row"><StatusBadge value="Draft" /></div>
      </div>

      <div className="dashboard-table">
        <table>
          <thead>
            <tr>
              <th>Mainan</th>
              <th>Rak</th>
              <th>Jumlah</th>
              <th>Usia</th>
              <th>Harga</th>
            </tr>
          </thead>
          <tbody>
            {computedItems.map((item) => (
              <tr key={item.no_baris}>
                <td><strong>{item.nama_produk}</strong></td>
                <td>{item.kode_rak}</td>
                <td>{item.jumlah}</td>
                <td>{item.usia_pengguna} tahun</td>
                <td>{formatRupiah(item.harga_satuan * item.jumlah)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="dashboard-mobile-cards">
        {computedItems.map((item) => (
          <article key={item.no_baris}>
            <h3>{item.nama_produk} × {item.jumlah}</h3>
            <p>Rak: {item.kode_rak}</p>
            <p>Usia pengguna: {item.usia_pengguna} tahun</p>
            <p>Harga: {formatRupiah(item.harga_satuan * item.jumlah)}</p>
          </article>
        ))}
      </div>

      <form className="owner-card emp-card-stack" onSubmit={handleFinalize}>
        <h3>Periksa sebelum diselesaikan</h3>

        <div className="owner-form-grid">
          <div className="owner-field">
            <label htmlFor="pay-method">Metode pembayaran</label>
            <select id="pay-method" value={metode} onChange={(e) => setMetode(e.target.value)}>
              {PAYMENT_METHODS.map((m) => (
                <option key={m.id_metode_pembayaran} value={m.nama_metode}>
                  {m.nama_metode}
                </option>
              ))}
            </select>
          </div>

          <div className="owner-field">
            <label htmlFor="pay-ref">Referensi pembayaran</label>
            <input
              id="pay-ref"
              type="text"
              value={referensi}
              placeholder="Contoh: DEMO-QRIS-002 (opsional untuk Tunai)"
              onChange={(e) => setReferensi(e.target.value)}
            />
          </div>

          <div className="owner-field">
            <label htmlFor="audit-created">Dibuat oleh</label>
            <input id="audit-created" type="text" readOnly value={`${trx.created_by} · ${trx.created_role}`} />
          </div>

          <div className="owner-field">
            <label htmlFor="audit-updated">Terakhir diperbarui oleh</label>
            <input
              id="audit-updated"
              type="text"
              readOnly
              value={trx.updated_by ? `${trx.updated_by} · ${trx.updated_role}` : "Rani · Kasir Denpasar (saat ini)"}
            />
          </div>

          {computedItems.map((item) => (
            <div key={item.no_baris} className="owner-field">
              <label htmlFor={`disc-${item.no_baris}`}>
                Potongan per produk · {item.nama_produk}
              </label>
              <input
                id={`disc-${item.no_baris}`}
                type="number"
                min="0"
                max={item.harga_satuan}
                value={discounts[item.no_baris] ?? "0"}
                onChange={(e) =>
                  setDiscounts((prev) => ({ ...prev, [item.no_baris]: e.target.value }))
                }
              />
            </div>
          ))}
        </div>

        <div className="emp-promo-box">
          <strong>Promo nota · {activePromos.length} diterapkan</strong>
          <div className="emp-promo-list">
            {AVAILABLE_PROMOS.map((promo) => {
              const checked = selectedPromoIds.includes(promo.id_promo);
              const nominalText =
                promo.jenis_diskon === "persen"
                  ? `−${promo.nilai_diskon}%`
                  : `−${formatRupiah(promo.nilai_diskon)}`;
              return (
                <label key={promo.id_promo} className="emp-promo-check">
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => togglePromo(promo.id_promo)}
                  />
                  <span>{promo.nama_promo} <strong>{nominalText}</strong></span>
                </label>
              );
            })}
          </div>
        </div>

        <div className="owner-callout">
          <strong>Konfirmasi poin pelanggan</strong>
          {trx.id_pelanggan !== null ? (
            <>
              <p style={{ margin: "0 0 8px" }}>
                Saldo {(trx.saldo_poin_sebelum || 0).toLocaleString("id-ID")} poin · Pilih keputusan
                penukaran poin untuk {trx.pembeli}.
              </p>
              <div className="owner-field" style={{ maxWidth: "320px" }}>
                <label htmlFor="point-decision">Keputusan poin</label>
                <select
                  id="point-decision"
                  value={pointDecision}
                  onChange={(e) => setPointDecision(e.target.value)}
                >
                  <option value="tidak_gunakan">Tidak menggunakan poin</option>
                  <option value="gunakan">Gunakan poin (simulasi potongan)</option>
                </select>
              </div>
            </>
          ) : (
            <p style={{ margin: 0 }}>
              Pembeli nonmember: <code>status_penggunaan_poin = tidak_berlaku</code>, saldo dan
              potongan poin bernilai 0.
            </p>
          )}
        </div>

        <div className="emp-total-bar">
          <div>
            <strong>Total pembayaran</strong>
            <p className="small muted" style={{ margin: "2px 0 0" }}>
              Subtotal {formatRupiah(subtotalSetelahDiskonBarang)} − Promo {formatRupiah(totalPromo)} −
              Poin {formatRupiah(potonganPoin)}
            </p>
          </div>
          <strong className="emp-total-value">{formatRupiah(totalPembayaran)}</strong>
        </div>

        {errorMsg && <div className="login-error-box" role="alert">{errorMsg}</div>}

        <div className="owner-actions-row">
          <button type="submit" className="button">Selesaikan transaksi</button>
          <button
            type="button"
            className="button button-outline"
            onClick={() => go("/pratinjau/karyawan/transaksi")}
          >
            Kembali ke daftar nota
          </button>
        </div>
      </form>
    </div>
  );
}

/* 4. TRANSAKSI SELESAI */
export function EmployeeTransactionSuccessView({ trx, go }) {
  if (!trx) {
    return (
      <div className="owner-section">
        <h1>Nota tidak ditemukan</h1>
        <button type="button" className="button" onClick={() => go("/pratinjau/karyawan/transaksi")}>
          Kembali ke daftar nota
        </button>
      </div>
    );
  }

  const { subtotal, totalPromo, potonganPoin, totalBayar } = computeTransactionTotals(trx);
  return (
    <div className="owner-section">
      <div className="owner-header-block">
        <div className="workspace-accent" />
        <p className="eyebrow">TRANSAKSI SELESAI</p>
        <h1>Nota berhasil diselesaikan.</h1>
        <p className="muted">
          {trx.nomor_nota} · Pembayaran dicatat oleh {trx.updated_by || trx.created_by}
        </p>
        <div className="owner-badge-row"><StatusBadge value="Selesai" /></div>
      </div>

      <section className="owner-card emp-summary-card">
        <div className="emp-summary-row">
          <span className="muted">Pembeli</span>
          <strong>{trx.pembeli}</strong>
        </div>
        <div className="emp-summary-row">
          <span className="muted">Metode pembayaran</span>
          <strong>{trx.metode_pembayaran}</strong>
        </div>
        <div className="emp-summary-row">
          <span className="muted">Ringkasan potongan</span>
          <span>
            Subtotal {formatRupiah(subtotal)} · Promo −{formatRupiah(totalPromo)} · Poin −
            {formatRupiah(potonganPoin)}
          </span>
        </div>
        <div className="emp-summary-row emp-summary-total">
          <strong>Total pembayaran</strong>
          <strong className="emp-total-value">{formatRupiah(totalBayar)}</strong>
        </div>
        <p className="small muted" style={{ margin: "8px 0 0" }}>
          Stok dan saldo poin telah diperbarui (simulasi lokal).
        </p>
      </section>

      <div className="owner-actions-row">
        <button type="button" className="button" onClick={() => go("/pratinjau/karyawan/transaksi")}>
          Kembali ke daftar nota
        </button>
        <button
          type="button"
          className="button button-outline"
          onClick={() => go(`/pratinjau/karyawan/transaksi/${trx.nomor_nota}`)}
        >
          Lihat detail nota
        </button>
      </div>
    </div>
  );
}

/* 5. PELANGGAN / MEMBER */
export function EmployeeCustomersView({ customers }) {
  const [query, setQuery] = useState("");
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const qDigits = normalizePhone(query);
    if (!q) return customers;
    return customers.filter(
      (c) =>
        c.nomor_member.toLowerCase().includes(q) ||
        c.kode_singkat.toLowerCase().includes(q) ||
        c.nama_pelanggan.toLowerCase().includes(q) ||
        (qDigits.length > 0 && c.no_telepon.includes(qDigits)),
    );
  }, [customers, query]);

  return (
    <div className="owner-section">
      <div className="owner-header-block">
        <div className="workspace-accent" />
        <p className="eyebrow">PELANGGAN</p>
        <h1>Kenali pembeli dari transaksinya.</h1>
        <p className="muted">Riwayat pembelian yang ditampilkan dibatasi pada lokasi penempatan.</p>
      </div>

      <div className="owner-toolbar">
        <div className="owner-field" style={{ maxWidth: "460px" }}>
          <label htmlFor="emp-search-customer">Cari pelanggan</label>
          <input
            id="emp-search-customer"
            type="search"
            placeholder="Nomor member, nama pelanggan, atau no. telepon (08...)"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
      </div>

      <div className="dashboard-table">
        <table>
          <thead>
            <tr>
              <th>Member</th>
              <th>Nama</th>
              <th>No. telepon</th>
              <th>Transaksi lokasi</th>
              <th>Saldo poin</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={5} className="muted">
                  Member tidak ditemukan. Pembelian nonmember tetap dapat diproses tanpa mendaftarkan member.
                </td>
              </tr>
            ) : (
              filtered.map((c) => (
                <tr key={c.id_pelanggan}>
                  <td><strong>{c.nomor_member}</strong></td>
                  <td>{c.nama_pelanggan}</td>
                  <td>{c.no_telepon}</td>
                  <td>{c.transaksi_lokasi} transaksi</td>
                  <td>{c.saldo_poin.toLocaleString("id-ID")}</td>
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
            <p>Transaksi lokasi: {c.transaksi_lokasi} transaksi</p>
            <p>Saldo poin: {c.saldo_poin.toLocaleString("id-ID")}</p>
          </article>
        ))}
      </div>

      <div className="owner-callout">
        <strong>Pembeli dan pengguna mainan bisa berbeda</strong>
        Tanggal lahir pembeli digunakan untuk profil. Usia pengguna dicatat pada produk yang dibeli.
      </div>
    </div>
  );
}

/* 6. STOK TOKO LAIN */
export function EmployeeOtherStoresStockView() {
  const [query, setQuery] = useState("");
  const filtered = OTHER_STORE_STOCKS.filter(
    (row) =>
      row.produk.toLowerCase().includes(query.toLowerCase()) ||
      row.sku.toLowerCase().includes(query.toLowerCase()) ||
      row.kategori.toLowerCase().includes(query.toLowerCase()),
  );

  return (
    <div className="owner-section">
      <div className="owner-header-block">
        <div className="workspace-accent" />
        <p className="eyebrow">STOK TOKO LAIN</p>
        <h1>Cek ketersediaan di cabang aktif lain.</h1>
        <p className="muted">
          Jika stok di Denpasar kosong, kasir dapat membantu mengarahkan pelanggan ke toko aktif lain.
        </p>
      </div>

      <div className="owner-toolbar">
        <div className="owner-field" style={{ maxWidth: "420px" }}>
          <label htmlFor="emp-search-stock">Cari mainan atau SKU</label>
          <input
            id="emp-search-stock"
            type="search"
            placeholder="Contoh: Gundam, LEGO, DUM-KS-001"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
      </div>

      <div className="dashboard-table">
        <table>
          <thead>
            <tr>
              <th>Produk</th>
              <th>SKU</th>
              <th>Rentang usia</th>
              <th>Toko Denpasar</th>
              <th>Toko Kuta</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((row) => (
              <tr key={row.sku}>
                <td><strong>{row.produk}</strong></td>
                <td>{row.sku}</td>
                <td>{row.usia}</td>
                <td><StatusBadge value={row.denpasar > 0 ? `${row.denpasar} unit` : "Habis"} /></td>
                <td><StatusBadge value={row.kuta > 0 ? `${row.kuta} unit` : "Habis"} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="dashboard-mobile-cards">
        {filtered.map((row) => (
          <article key={row.sku}>
            <h3>{row.produk}</h3>
            <p>SKU: {row.sku}</p>
            <p>Rentang usia: {row.usia}</p>
            <p>Denpasar: {row.denpasar > 0 ? `${row.denpasar} unit` : "Habis"}</p>
            <p>Kuta: {row.kuta > 0 ? `${row.kuta} unit` : "Habis"}</p>
          </article>
        ))}
      </div>

      <div className="owner-callout">
        <strong>Stok gudang dan transaksi lintas toko dibatasi</strong>
        Tampilan ini hanya menjumlahkan stok siap jual dari toko aktif (tidak mencampur gudang). Kasir
        Denpasar tetap hanya dapat membuat nota dari persediaan toko Denpasar.
      </div>
    </div>
  );
}