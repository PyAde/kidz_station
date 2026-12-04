import { useEffect, useMemo, useState } from "react";
import OwnerAnalytics from "./OwnerAnalytics.jsx";
import NotaListSection from "../../../components/internal/NotaListSection.jsx";
import {
  formatAngkaSumbu,
  hitungSkalaSumbu,
  persenSkala,
} from "../../../components/charts/skalaSumbu.js";
import {
  ambilDetailTransaksi,
  ambilSemuaLaporanOwner,
} from "../../../services/reportService.js";

const rupiahFormatter = new Intl.NumberFormat("id-ID", {
  style: "currency",
  currency: "IDR",
  maximumFractionDigits: 0,
});

export function formatRupiah(nilai) {
  return rupiahFormatter.format(Number(nilai || 0));
}

function formatWaktu(isoString) {
  if (!isoString) return "—";
  const tanggal = new Date(isoString);
  if (Number.isNaN(tanggal.getTime())) return isoString;
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(tanggal);
}

function formatRentangUsia(rentang) {
  if (!rentang) return "—";
  if (rentang.usia_akhir === null || rentang.usia_akhir === undefined) {
    return `${rentang.usia_awal} tahun ke atas`;
  }
  return `${rentang.usia_awal}–${rentang.usia_akhir} tahun`;
}

function StatusBadge({ value }) {
  const lower = String(value || "").toLowerCase();
  const tone =
    lower === "selesai" || lower === "aktif" || lower === "dijual"
      ? "success"
      : lower === "dibatalkan" || lower === "tidak dijual" || lower === "habis"
        ? "danger"
        : "warning";
  const label = value ? value.charAt(0).toUpperCase() + value.slice(1) : "—";
  return <span className={`status status-${tone}`}>{label}</span>;
}

/* 1. RINGKASAN USAHA (GRAFIK & LOKASI DARI API) */
export function OwnerSummaryView({ laporan, locations, go }) {
  const penjualan = laporan?.penjualan ?? [];
  const produkTerlaris = laporan?.produkTerlaris ?? [];
  const kategori = laporan?.kategori ?? [];
  const stokMenipis = laporan?.stokMenipis ?? [];

  const totalBersih = penjualan.reduce(
    (sum, item) => sum + Number(item.penjualan_bersih || 0),
    0,
  );
  const totalTransaksi = penjualan.reduce(
    (sum, item) => sum + Number(item.jumlah_transaksi || 0),
    0,
  );
  const totalUnitTerjual = kategori.reduce(
    (sum, item) => sum + Number(item.jumlah_terjual || 0),
    0,
  );

  const chartData = useMemo(() => {
    const sliced = penjualan.slice(-10);
    const maxVal = sliced.reduce(
      (max, item) => Math.max(max, Number(item.penjualan_bersih || 0)),
      0,
    );
    return sliced.map((item) => {
      const nilai = Number(item.penjualan_bersih || 0);
      const juta = nilai / 1_000_000;
      return {
        periode: item.periode,
        label: item.periode.slice(5), // MM-DD
        juta,
        nilai,
        transaksi: item.jumlah_transaksi,
        peak: maxVal > 0 && nilai === maxVal,
      };
    });
  }, [penjualan]);

  const maxJuta = chartData.reduce((max, item) => Math.max(max, item.juta), 0);
  const skala = maxJuta > 0 ? hitungSkalaSumbu(maxJuta) : null;

  return (
    <div className="owner-section">
      <div className="owner-header-block">
        <div className="workspace-accent" />
        <p className="eyebrow">RINGKASAN USAHA</p>
        <h1>Lihat toko secara menyeluruh.</h1>
        <p className="muted">
          Seluruh periode · Semua lokasi · Data aktual database
        </p>
      </div>

      <div className="metric-grid">
        <section className="metric">
          <p>Penjualan bersih</p>
          <h2>{formatRupiah(totalBersih)}</h2>
          <p className="small">{totalTransaksi} transaksi selesai</p>
        </section>
        <section className="metric">
          <p>Unit terjual</p>
          <h2>{totalUnitTerjual} unit</h2>
          <p className="small">Akumulasi seluruh kategori</p>
        </section>
        <section className="metric">
          <p>Stok perlu ditinjau</p>
          <h2>{stokMenipis.length} posisi rak</h2>
          <p className="small">Stok siap jual ≤ batas minimum</p>
        </section>
      </div>

      <div className="owner-grid-chart">
        <section className="owner-card">
          <h3>Penjualan bersih per hari</h3>
          <p className="small muted">
            Dalam juta rupiah (maks. 10 hari terakhir)
          </p>
          {skala && chartData.length > 0 ? (
            <div
              className="owner-barchart-frame"
              aria-label="Grafik penjualan harian"
            >
              <div className="owner-y-axis" aria-hidden="true">
                <span className="owner-y-sizer">
                  {formatAngkaSumbu(skala.batasAtas)}
                </span>
                {skala.ticks.map((tick) => (
                  <span
                    key={tick}
                    className="owner-y-tick"
                    style={{
                      bottom: `${persenSkala(tick, skala.batasAtas)}%`,
                    }}
                  >
                    {formatAngkaSumbu(tick)}
                  </span>
                ))}
              </div>
              <div className="owner-barchart">
                {skala.ticks.map((tick) => (
                  <span
                    key={tick}
                    aria-hidden="true"
                    className={`owner-grid-line ${tick === 0 ? "is-base" : ""}`}
                    style={{
                      bottom: `${persenSkala(tick, skala.batasAtas)}%`,
                    }}
                  />
                ))}
                {chartData.map((item) => (
                  <div key={item.periode} className="owner-bar-col">
                    <div
                      className={`owner-bar ${item.peak ? "is-peak" : ""}`}
                      style={{
                        height: `${persenSkala(item.juta, skala.batasAtas)}%`,
                      }}
                      title={`${item.periode}: ${formatRupiah(item.nilai)} (${item.transaksi} nota)`}
                    />
                  </div>
                ))}
              </div>
              <div className="owner-x-axis">
                {chartData.map((item) => (
                  <span key={item.periode} className="owner-bar-label">
                    {item.label}
                  </span>
                ))}
              </div>
            </div>
          ) : (
            <p className="muted">
              Belum ada data transaksi selesai untuk ditampilkan pada grafik.
            </p>
          )}
        </section>

        <section className="owner-card">
          <h3>Mainan terlaris</h3>
          {produkTerlaris.length === 0 ? (
            <p className="muted">Belum ada transaksi selesai.</p>
          ) : (
            <ul className="owner-rank-list">
              {produkTerlaris.map((item) => (
                <li key={item.id_produk}>
                  <span>
                    {item.nama_produk}{" "}
                    <span className="small muted">({item.sku})</span>
                  </span>
                  <strong>{item.jumlah_terjual} unit</strong>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <h2 className="workspace-heading">Lokasi tercatat</h2>
      <div className="dashboard-table">
        <table>
          <thead>
            <tr>
              <th>Kode</th>
              <th>Lokasi</th>
              <th>Jenis</th>
              <th>Alamat / Keterangan</th>
            </tr>
          </thead>
          <tbody>
            {locations.map((loc) => (
              <tr key={loc.id_lokasi}>
                <td>
                  <strong>{loc.kode_lokasi}</strong>
                </td>
                <td>{loc.nama_lokasi}</td>
                <td>{loc.jenis_lokasi}</td>
                <td>{loc.alamat_lokasi || "Tercatat pada data persediaan"}</td>
              </tr>
            ))}
            {locations.length === 0 && (
              <tr>
                <td colSpan={4} className="muted">
                  Belum ada data lokasi.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="dashboard-mobile-cards">
        {locations.map((loc) => (
          <article key={loc.id_lokasi}>
            <h3>
              {loc.nama_lokasi} ({loc.kode_lokasi})
            </h3>
            <p>Jenis: {loc.jenis_lokasi}</p>
            <p>{loc.alamat_lokasi || "Tercatat pada data persediaan"}</p>
          </article>
        ))}
      </div>

      <div className="owner-actions-row">
        <button
          type="button"
          className="button"
          onClick={() => go("/internal/owner/laporan")}
        >
          Lihat lima laporan analitis
        </button>
        <button
          type="button"
          className="button button-outline"
          onClick={() => go("/internal/owner/persediaan")}
        >
          Lihat persediaan semua lokasi
        </button>
      </div>
    </div>
  );
}

/* 2. PENELUSURAN TRANSAKSI (BACA NOTA BERDASARKAN ID) */
export function OwnerTransactionsView({ laporan, locations = [], go }) {
  const [notaId, setNotaId] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  const penjualan = laporan?.penjualan ?? [];
  const pegawai = laporan?.pegawai ?? [];

  function handleCariNota(e) {
    e.preventDefault();
    const angka = Number(notaId.trim());
    if (!Number.isInteger(angka) || angka <= 0) {
      setErrorMsg(
        "Masukkan ID transaksi berupa bilangan bulat positif (misal: 1).",
      );
      return;
    }
    setErrorMsg("");
    go(`/internal/owner/transaksi/${angka}`);
  }

  return (
    <div className="owner-section">
      <div className="owner-header-block">
        <div className="workspace-accent" />
        <p className="eyebrow">TRANSAKSI TOKO</p>
        <h1>Penelusuran nota lintas toko</h1>
        <p className="muted">
          Tampilan baca saja. Owner dapat membuka detail nota dari seluruh
          cabang toko.
        </p>
      </div>

      <form className="owner-card" onSubmit={handleCariNota}>
        <h2 className="workspace-heading" style={{ marginTop: 0 }}>
          Buka detail nota berdasarkan ID transaksi
        </h2>
        <div className="owner-toolbar" style={{ marginBottom: 0 }}>
          <label className="owner-field" style={{ maxWidth: "280px" }}>
            ID Transaksi
            <input
              type="number"
              min="1"
              step="1"
              placeholder="Contoh: 1"
              value={notaId}
              onChange={(e) => {
                setNotaId(e.target.value);
                setErrorMsg("");
              }}
              required
            />
          </label>
          <button type="submit" className="button">
            Buka detail nota
          </button>
        </div>
        {errorMsg && (
          <p className="small" role="alert" style={{ marginTop: "8px" }}>
            {errorMsg}
          </p>
        )}
      </form>

      <NotaListSection
        heading="Semua nota"
        locations={locations}
        showLocation
        onOpen={(trx) => go(`/internal/owner/transaksi/${trx.id_transaksi}`)}
        actionLabel={() => "Lihat detail"}
      />

      <h2 className="workspace-heading">
        Ringkasan transaksi selesai per hari
      </h2>
      <div className="dashboard-table">
        <table>
          <thead>
            <tr>
              <th>Tanggal</th>
              <th>Jumlah nota selesai</th>
              <th>Total penjualan bersih</th>
            </tr>
          </thead>
          <tbody>
            {penjualan.map((row) => (
              <tr key={row.periode}>
                <td>
                  <strong>{row.periode}</strong>
                </td>
                <td>{row.jumlah_transaksi}</td>
                <td>{formatRupiah(row.penjualan_bersih)}</td>
              </tr>
            ))}
            {penjualan.length === 0 && (
              <tr>
                <td colSpan={3} className="muted">
                  Belum ada transaksi selesai tercatat.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <h2 className="workspace-heading">Ringkasan transaksi per pegawai</h2>
      <div className="dashboard-table">
        <table>
          <thead>
            <tr>
              <th>Pegawai</th>
              <th>Nota selesai</th>
              <th>Penjualan bersih</th>
            </tr>
          </thead>
          <tbody>
            {pegawai.map((row) => (
              <tr key={row.id_pengguna}>
                <td>
                  <strong>{row.nama_lengkap}</strong>
                </td>
                <td>{row.jumlah_transaksi}</td>
                <td>{formatRupiah(row.penjualan_bersih)}</td>
              </tr>
            ))}
            {pegawai.length === 0 && (
              <tr>
                <td colSpan={3} className="muted">
                  Belum ada transaksi selesai tercatat.
                </td>
              </tr>
            )}
          </tbody>
        </table>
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

/* 3. DETAIL NOTA (BACA SAJA DARI GET /api/internal/transaksi/{id}) */
export function OwnerTransactionDetailView({
  idTransaksi,
  namaLokasiById,
  go,
}) {
  const [nota, setNota] = useState(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    const idAngka = Number(idTransaksi);
    if (!Number.isInteger(idAngka) || idAngka <= 0) {
      setLoading(false);
      setErrorMsg(
        "ID transaksi tidak valid. Gunakan angka ID nota yang ada di database.",
      );
      return;
    }

    const controller = new AbortController();
    setLoading(true);
    setErrorMsg("");

    ambilDetailTransaksi(idAngka, { signal: controller.signal })
      .then((data) => setNota(data))
      .catch((err) => {
        if (err.name === "AbortError") return;
        setErrorMsg(err.message || "Gagal memuat detail nota.");
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [idTransaksi]);

  if (loading) {
    return (
      <div className="owner-section">
        <p className="muted">Memuat detail nota #{idTransaksi}...</p>
      </div>
    );
  }

  if (errorMsg || !nota) {
    return (
      <div className="owner-section">
        <div className="owner-callout staff-callout-danger" role="alert">
          <strong>Nota tidak dapat dibuka</strong>
          {errorMsg || "Data nota tidak ditemukan."}
        </div>
        <div className="owner-actions-row">
          <button
            type="button"
            className="button button-outline"
            onClick={() => go("/internal/owner/transaksi")}
          >
            Kembali ke penelusuran nota
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="owner-section">
      <div className="owner-header-block">
        <div className="workspace-accent" />
        <p className="eyebrow">DETAIL NOTA · ID #{nota.id_transaksi}</p>
        <h1>{nota.nomor_nota}</h1>
        <p className="muted">
          {namaLokasiById(nota.id_lokasi)} ·{" "}
          {formatWaktu(nota.tanggal_transaksi)}
        </p>
        <div className="owner-badge-row">
          <StatusBadge value={nota.status_transaksi} />
        </div>
      </div>

      <div className="owner-callout">
        <strong>Informasi pembeli & pembayaran</strong>
        {nota.pelanggan
          ? `Member ${nota.pelanggan.nama_pelanggan} (${nota.pelanggan.nomor_member} · ${nota.pelanggan.no_telepon})`
          : "Pembeli nonmember"}
        {" · "}
        {nota.pembayaran
          ? `${nota.pembayaran.nama_metode} · Total dibayar ${formatRupiah(nota.pembayaran.jumlah_pembayaran)}${
              nota.pembayaran.referensi_pembayaran
                ? ` · Ref: ${nota.pembayaran.referensi_pembayaran}`
                : ""
            }`
          : "Belum ada catatan pembayaran."}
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
            {(nota.baris ?? []).map((baris) => (
              <tr key={baris.no_baris}>
                <td>{baris.no_baris}</td>
                <td>
                  <strong>{baris.nama_produk}</strong>
                  <div className="small muted">{baris.sku}</div>
                </td>
                <td>{baris.usia_pengguna} th</td>
                <td>{baris.jumlah}</td>
                <td>{formatRupiah(baris.harga_satuan)}</td>
                <td>{formatRupiah(baris.potongan_per_produk)}</td>
                <td>
                  <strong>{formatRupiah(baris.subtotal)}</strong>
                </td>
              </tr>
            ))}
            {(nota.baris ?? []).length === 0 && (
              <tr>
                <td colSpan={7} className="muted">
                  Nota belum memiliki baris barang.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {(nota.promo ?? []).length > 0 && (
        <div className="owner-callout">
          <strong>Promo terpasang</strong>
          {nota.promo
            .map(
              (p) => `${p.nama_promo} (-${formatRupiah(p.nominal_potongan)})`,
            )
            .join(" · ")}
        </div>
      )}

      {nota.ringkasan && (
        <div className="owner-callout">
          <strong>Ringkasan nilai nota</strong>
          Subtotal {formatRupiah(nota.ringkasan.subtotal)} · Potongan barang{" "}
          {formatRupiah(nota.ringkasan.potongan_barang)} · Potongan promo{" "}
          {formatRupiah(nota.ringkasan.potongan_promo)} · Potongan poin{" "}
          {formatRupiah(nota.ringkasan.potongan_poin)} · Total bayar{" "}
          <strong>{formatRupiah(nota.ringkasan.total_bayar)}</strong>
        </div>
      )}

      <div className="owner-actions-row">
        <button
          type="button"
          className="button button-outline"
          onClick={() => go("/internal/owner/transaksi")}
        >
          Kembali ke penelusuran nota
        </button>
      </div>
    </div>
  );
}

/* 4. LAPORAN PENJUALAN & 5 LAPORAN ANALITIS (TERHUBUNG KE API NO. 13) */
export function OwnerSalesReportView({
  initialLaporan,
  locations,
  namaLokasiById,
  go,
}) {
  const [idLokasi, setIdLokasi] = useState("");
  const [per, setPer] = useState("hari");
  const [dari, setDari] = useState("");
  const [sampai, setSampai] = useState("");

  const [laporan, setLaporan] = useState(initialLaporan);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const isDefaultFilter = !idLokasi && per === "hari" && !dari && !sampai;

  useEffect(() => {
    if (isDefaultFilter && initialLaporan) {
      setLaporan(initialLaporan);
      setErrorMsg("");
      return;
    }

    if (dari && sampai && dari > sampai) {
      setErrorMsg("Tanggal awal tidak boleh melewati tanggal akhir.");
      return;
    }

    const controller = new AbortController();
    setLoading(true);
    setErrorMsg("");

    ambilSemuaLaporanOwner({
      per,
      batas: 5,
      id_lokasi: idLokasi ? Number(idLokasi) : undefined,
      dari: dari || undefined,
      sampai: sampai || undefined,
      signal: controller.signal,
    })
      .then((hasil) => setLaporan(hasil))
      .catch((err) => {
        if (err.name === "AbortError") return;
        setErrorMsg(err.message || "Gagal memuat laporan dari server.");
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [idLokasi, per, dari, sampai, isDefaultFilter, initialLaporan]);

  const penjualan = laporan?.penjualan ?? [];
  const kategori = laporan?.kategori ?? [];
  const stokMenipis = laporan?.stokMenipis ?? [];

  const totalBersih = penjualan.reduce(
    (sum, item) => sum + Number(item.penjualan_bersih || 0),
    0,
  );
  const totalTransaksi = penjualan.reduce(
    (sum, item) => sum + Number(item.jumlah_transaksi || 0),
    0,
  );
  const totalKotor = kategori.reduce(
    (sum, item) => sum + Number(item.penjualan_kotor || 0),
    0,
  );
  const totalUnit = kategori.reduce(
    (sum, item) => sum + Number(item.jumlah_terjual || 0),
    0,
  );

  const lokasiLabel = idLokasi
    ? namaLokasiById(Number(idLokasi))
    : "Semua lokasi";
  const periodeLabel =
    dari && sampai
      ? `${dari} s.d. ${sampai}`
      : dari
        ? `Mulai ${dari}`
        : sampai
          ? `Sampai ${sampai}`
          : "Seluruh periode";

  function resetFilter() {
    setIdLokasi("");
    setPer("hari");
    setDari("");
    setSampai("");
    setErrorMsg("");
  }

  return (
    <div className="owner-section">
      <div className="owner-header-block">
        <div className="workspace-accent" />
        <p className="eyebrow">LAPORAN USAHA</p>
        <h1>Angka penjualan yang bisa ditelusuri.</h1>
        <p className="muted">
          Laporan hanya menghitung transaksi selesai yang tidak dihapus.
        </p>
      </div>

      <div className="owner-card">
        <div className="owner-form-grid">
          <label className="owner-field">
            Dari tanggal
            <input
              type="date"
              value={dari}
              onChange={(e) => setDari(e.target.value)}
            />
          </label>

          <label className="owner-field">
            Sampai tanggal
            <input
              type="date"
              value={sampai}
              onChange={(e) => setSampai(e.target.value)}
            />
          </label>

          <label className="owner-field">
            Kelompok periode
            <select value={per} onChange={(e) => setPer(e.target.value)}>
              <option value="hari">Per hari (YYYY-MM-DD)</option>
              <option value="bulan">Per bulan (YYYY-MM)</option>
            </select>
          </label>

          <label className="owner-field">
            Lokasi
            <select
              value={idLokasi}
              onChange={(e) => setIdLokasi(e.target.value)}
            >
              <option value="">Semua lokasi</option>
              {locations.map((loc) => (
                <option key={loc.id_lokasi} value={loc.id_lokasi}>
                  {loc.nama_lokasi} ({loc.kode_lokasi})
                </option>
              ))}
            </select>
          </label>
        </div>

        {!isDefaultFilter && (
          <div className="owner-actions-row" style={{ marginTop: "12px" }}>
            <button
              type="button"
              className="button button-outline"
              onClick={resetFilter}
            >
              Reset filter
            </button>
          </div>
        )}
      </div>

      {errorMsg && (
        <div className="owner-callout staff-callout-danger" role="alert">
          <strong>Filter tidak dapat dimuat</strong>
          {errorMsg}
        </div>
      )}

      <div className="metric-grid">
        <section className="metric">
          <p>Penjualan bersih</p>
          <h2>{formatRupiah(totalBersih)}</h2>
          <p className="small">{totalTransaksi} nota selesai</p>
        </section>
        <section className="metric">
          <p>Penjualan kotor</p>
          <h2>{formatRupiah(totalKotor)}</h2>
          <p className="small">{totalUnit} unit terjual sebelum potongan</p>
        </section>
        <section className="metric">
          <p>Stok menipis saat ini</p>
          <h2>{stokMenipis.length} rak</h2>
          <p className="small">{lokasiLabel}</p>
        </section>
      </div>

      <OwnerAnalytics
        laporan={laporan}
        lokasiLabel={lokasiLabel}
        periodeLabel={periodeLabel}
        per={per}
        namaLokasiById={namaLokasiById}
        loading={loading}
      />

      <div className="owner-actions-row">
        <button
          type="button"
          className="button button-outline"
          onClick={() => go("/internal/owner/transaksi")}
        >
          Buka penelusuran nota
        </button>
      </div>
    </div>
  );
}

/* 5. PERSEDIAAN SEMUA LOKASI (TERHUBUNG KE API NO. 7) */
export function OwnerInventoryView({
  inventory,
  products,
  locations,
  namaLokasiById,
  onCreateStock,
  onUpdateStock,
}) {
  const [filterLokasi, setFilterLokasi] = useState("");
  const [onlyLow, setOnlyLow] = useState(false);
  const [query, setQuery] = useState("");
  const [showAdd, setShowAdd] = useState(false);
  const [editing, setEditing] = useState(null);

  const [addForm, setAddForm] = useState({
    id_lokasi: "",
    id_produk: "",
    kode_rak: "",
    stok_total: "0",
    stok_disisihkan: "0",
    batas_stok_minimum: "0",
    biaya_rata_rata: "0",
  });
  const [editForm, setEditForm] = useState({
    stok_total: "0",
    stok_disisihkan: "0",
    batas_stok_minimum: "0",
  });
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [notice, setNotice] = useState("");

  const keyword = query.trim().toLowerCase();
  const visibleRows = inventory.filter((row) => {
    if (filterLokasi && String(row.id_lokasi) !== filterLokasi) return false;
    if (onlyLow && !row.menipis && row.stok_tersedia > 0) return false;
    if (!keyword) return true;
    const lokasiNama = namaLokasiById(row.id_lokasi, row.kode_lokasi);
    return `${lokasiNama} ${row.kode_lokasi} ${row.nama_produk} ${row.sku} ${row.kode_rak}`
      .toLowerCase()
      .includes(keyword);
  });

  function startEdit(row) {
    setShowAdd(false);
    setNotice("");
    setErrorMsg("");
    setEditing(row);
    setEditForm({
      stok_total: String(row.stok_total),
      stok_disisihkan: String(row.stok_disisihkan),
      batas_stok_minimum: String(row.batas_stok_minimum),
    });
  }

  async function handleAddSubmit(e) {
    e.preventDefault();
    if (saving) return;

    const total = Number(addForm.stok_total);
    const reserved = Number(addForm.stok_disisihkan);
    const minStock = Number(addForm.batas_stok_minimum);
    const cost = Number(addForm.biaya_rata_rata || 0);

    if (!addForm.id_lokasi || !addForm.id_produk || !addForm.kode_rak.trim()) {
      setErrorMsg("Lokasi, produk, dan kode rak wajib diisi.");
      return;
    }
    if (reserved > total) {
      setErrorMsg("Stok disisihkan tidak boleh melebihi stok total.");
      return;
    }

    setSaving(true);
    setErrorMsg("");
    try {
      const created = await onCreateStock({
        id_lokasi: Number(addForm.id_lokasi),
        id_produk: Number(addForm.id_produk),
        kode_rak: addForm.kode_rak.trim().toUpperCase(),
        stok_total: total,
        stok_disisihkan: reserved,
        batas_stok_minimum: minStock,
        biaya_rata_rata: cost,
      });
      setShowAdd(false);
      setAddForm({
        id_lokasi: "",
        id_produk: "",
        kode_rak: "",
        stok_total: "0",
        stok_disisihkan: "0",
        batas_stok_minimum: "0",
        biaya_rata_rata: "0",
      });
      setNotice(
        `Stok ${created.nama_produk} di ${created.kode_lokasi} rak ${created.kode_rak} berhasil ditambahkan.`,
      );
    } catch (err) {
      setErrorMsg(err.message || "Gagal menambahkan persediaan.");
    } finally {
      setSaving(false);
    }
  }

  async function handleEditSubmit(e) {
    e.preventDefault();
    if (saving || !editing) return;

    const total = Number(editForm.stok_total);
    const reserved = Number(editForm.stok_disisihkan);
    const minStock = Number(editForm.batas_stok_minimum);
    if (reserved > total) {
      setErrorMsg("Stok disisihkan tidak boleh melebihi stok total.");
      return;
    }

    setSaving(true);
    setErrorMsg("");
    try {
      const updated = await onUpdateStock(editing.id_persediaan, {
        stok_total: total,
        stok_disisihkan: reserved,
        batas_stok_minimum: minStock,
      });
      setEditing(null);
      setNotice(
        `Stok ${updated.nama_produk} (${updated.kode_lokasi} · ${updated.kode_rak}) berhasil diperbarui.`,
      );
    } catch (err) {
      setErrorMsg(err.message || "Gagal memperbarui stok.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="owner-section">
      <div className="owner-header-block">
        <div className="workspace-accent" />
        <p className="eyebrow">PERSEDIAAN SELURUH LOKASI</p>
        <h1>Toko dan gudang dalam satu tampilan.</h1>
        <p className="muted">
          Bandingkan dan perbarui stok total, disisihkan, dan siap jual lintas
          lokasi.
        </p>
      </div>

      {notice && (
        <div className="owner-callout owner-callout-success" role="status">
          <strong>Berhasil</strong>
          {notice}
        </div>
      )}

      {showAdd && (
        <form className="owner-card" onSubmit={handleAddSubmit}>
          <h2 className="workspace-heading" style={{ marginTop: 0 }}>
            Tambah posisi stok baru
          </h2>
          <div className="owner-form-grid">
            <label className="owner-field">
              Lokasi
              <select
                value={addForm.id_lokasi}
                onChange={(e) =>
                  setAddForm((p) => ({ ...p, id_lokasi: e.target.value }))
                }
                required
              >
                <option value="">Pilih lokasi</option>
                {locations.map((loc) => (
                  <option key={loc.id_lokasi} value={loc.id_lokasi}>
                    {loc.nama_lokasi} ({loc.kode_lokasi})
                  </option>
                ))}
              </select>
            </label>

            <label className="owner-field">
              Produk
              <select
                value={addForm.id_produk}
                onChange={(e) =>
                  setAddForm((p) => ({ ...p, id_produk: e.target.value }))
                }
                required
              >
                <option value="">Pilih produk</option>
                {products.map((prod) => (
                  <option key={prod.id_produk} value={prod.id_produk}>
                    {prod.sku} — {prod.nama_produk}
                  </option>
                ))}
              </select>
            </label>

            <label className="owner-field">
              Kode rak
              <input
                type="text"
                maxLength={20}
                placeholder="Contoh: R-01"
                value={addForm.kode_rak}
                onChange={(e) =>
                  setAddForm((p) => ({ ...p, kode_rak: e.target.value }))
                }
                required
              />
            </label>

            <label className="owner-field">
              Stok total
              <input
                type="number"
                min="0"
                value={addForm.stok_total}
                onChange={(e) =>
                  setAddForm((p) => ({ ...p, stok_total: e.target.value }))
                }
                required
              />
            </label>

            <label className="owner-field">
              Stok disisihkan
              <input
                type="number"
                min="0"
                value={addForm.stok_disisihkan}
                onChange={(e) =>
                  setAddForm((p) => ({ ...p, stok_disisihkan: e.target.value }))
                }
                required
              />
            </label>

            <label className="owner-field">
              Batas stok minimum
              <input
                type="number"
                min="0"
                value={addForm.batas_stok_minimum}
                onChange={(e) =>
                  setAddForm((p) => ({
                    ...p,
                    batas_stok_minimum: e.target.value,
                  }))
                }
                required
              />
            </label>

            <label className="owner-field">
              Biaya rata-rata (Rp)
              <input
                type="number"
                min="0"
                step="0.01"
                value={addForm.biaya_rata_rata}
                onChange={(e) =>
                  setAddForm((p) => ({ ...p, biaya_rata_rata: e.target.value }))
                }
                required
              />
            </label>
          </div>

          {errorMsg && (
            <div
              className="owner-callout staff-callout-danger"
              role="alert"
              style={{ marginTop: "12px" }}
            >
              <strong>Gagal menyimpan</strong>
              {errorMsg}
            </div>
          )}

          <div className="owner-actions-row" style={{ marginTop: "16px" }}>
            <button type="submit" className="button" disabled={saving}>
              {saving ? "Menyimpan..." : "Simpan stok baru"}
            </button>
            <button
              type="button"
              className="button button-outline"
              onClick={() => {
                setShowAdd(false);
                setErrorMsg("");
              }}
            >
              Batal
            </button>
          </div>
        </form>
      )}

      {editing && (
        <form className="owner-card" onSubmit={handleEditSubmit}>
          <h2 className="workspace-heading" style={{ marginTop: 0 }}>
            Ubah stok · {editing.nama_produk} ({editing.kode_lokasi} · Rak{" "}
            {editing.kode_rak})
          </h2>
          <div className="owner-form-grid">
            <label className="owner-field">
              Stok total
              <input
                type="number"
                min="0"
                value={editForm.stok_total}
                onChange={(e) =>
                  setEditForm((p) => ({ ...p, stok_total: e.target.value }))
                }
                required
              />
            </label>

            <label className="owner-field">
              Stok disisihkan
              <input
                type="number"
                min="0"
                value={editForm.stok_disisihkan}
                onChange={(e) =>
                  setEditForm((p) => ({
                    ...p,
                    stok_disisihkan: e.target.value,
                  }))
                }
                required
              />
            </label>

            <label className="owner-field">
              Batas stok minimum
              <input
                type="number"
                min="0"
                value={editForm.batas_stok_minimum}
                onChange={(e) =>
                  setEditForm((p) => ({
                    ...p,
                    batas_stok_minimum: e.target.value,
                  }))
                }
                required
              />
            </label>
          </div>

          {errorMsg && (
            <div
              className="owner-callout staff-callout-danger"
              role="alert"
              style={{ marginTop: "12px" }}
            >
              <strong>Gagal memperbarui</strong>
              {errorMsg}
            </div>
          )}

          <div className="owner-actions-row" style={{ marginTop: "16px" }}>
            <button type="submit" className="button" disabled={saving}>
              {saving ? "Menyimpan..." : "Simpan perubahan"}
            </button>
            <button
              type="button"
              className="button button-outline"
              onClick={() => {
                setEditing(null);
                setErrorMsg("");
              }}
            >
              Batal
            </button>
          </div>
        </form>
      )}

      <div className="owner-toolbar">
        <label className="owner-field" style={{ maxWidth: "280px" }}>
          Cari produk / SKU / rak
          <input
            type="search"
            placeholder="Contoh: GP-078 atau R-01"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </label>

        <label className="owner-field" style={{ maxWidth: "240px" }}>
          Lokasi
          <select
            value={filterLokasi}
            onChange={(e) => setFilterLokasi(e.target.value)}
          >
            <option value="">Semua toko dan gudang</option>
            {locations.map((loc) => (
              <option key={loc.id_lokasi} value={loc.id_lokasi}>
                {loc.nama_lokasi} ({loc.kode_lokasi})
              </option>
            ))}
          </select>
        </label>

        <label className="owner-field" style={{ maxWidth: "200px" }}>
          Kondisi stok
          <select
            value={onlyLow ? "menipis" : "semua"}
            onChange={(e) => setOnlyLow(e.target.value === "menipis")}
          >
            <option value="semua">Semua stok</option>
            <option value="menipis">Stok menipis / habis</option>
          </select>
        </label>

        <button
          type="button"
          className="button"
          onClick={() => {
            setEditing(null);
            setErrorMsg("");
            setNotice("");
            setShowAdd((prev) => !prev);
          }}
        >
          {showAdd ? "Tutup form" : "Tambah stok"}
        </button>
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
              <th>Min.</th>
              <th>Pembaruan</th>
              <th>Aksi</th>
            </tr>
          </thead>
          <tbody>
            {visibleRows.map((row) => (
              <tr key={row.id_persediaan}>
                <td>
                  <strong>
                    {namaLokasiById(row.id_lokasi, row.kode_lokasi)} ·{" "}
                    {row.nama_produk}
                  </strong>
                  <div className="small muted">{row.sku}</div>
                </td>
                <td>{row.kode_rak}</td>
                <td>{row.stok_total}</td>
                <td>{row.stok_disisihkan}</td>
                <td>
                  <strong>{row.stok_tersedia}</strong>{" "}
                  {row.stok_tersedia === 0 ? (
                    <StatusBadge value="Habis" />
                  ) : row.menipis ? (
                    <StatusBadge value="Menipis" />
                  ) : null}
                </td>
                <td>{row.batas_stok_minimum}</td>
                <td className="small">
                  {row.diperbarui_oleh} · {formatWaktu(row.diperbarui_pada)}
                </td>
                <td>
                  <button
                    type="button"
                    className="button button-outline"
                    onClick={() => startEdit(row)}
                  >
                    Ubah
                  </button>
                </td>
              </tr>
            ))}
            {visibleRows.length === 0 && (
              <tr>
                <td colSpan={8} className="muted">
                  Tidak ada baris persediaan yang cocok.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="dashboard-mobile-cards">
        {visibleRows.map((row) => (
          <article key={row.id_persediaan}>
            <h3>
              {namaLokasiById(row.id_lokasi, row.kode_lokasi)} ·{" "}
              {row.nama_produk}
            </h3>
            <p>
              SKU: {row.sku} · Rak: {row.kode_rak}
            </p>
            <p>
              Total: {row.stok_total} · Disisihkan: {row.stok_disisihkan} · Siap
              jual: {row.stok_tersedia} (Min. {row.batas_stok_minimum})
            </p>
            <button
              type="button"
              className="button button-outline"
              onClick={() => startEdit(row)}
            >
              Ubah stok
            </button>
          </article>
        ))}
      </div>

      <div className="owner-callout">
        <strong>Katalog hanya menampilkan stok toko aktif</strong>
        Persediaan gudang dicatat terpisah dan tidak dihitung sebagai stok siap
        jual toko di website pelanggan.
      </div>
    </div>
  );
}

/* 6. PRODUK & RENTANG USIA (TERHUBUNG KE API NO. 7 + DELETE KHUSUS OWNER) */
export function OwnerProductsView({ products, onDeleteProduct, go }) {
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [deletingId, setDeletingId] = useState(null);
  const [errorMsg, setErrorMsg] = useState("");
  const [notice, setNotice] = useState("");

  const keyword = query.trim().toLowerCase();
  const filtered = products.filter((prod) => {
    if (statusFilter && prod.status_produk !== statusFilter) return false;
    if (!keyword) return true;
    return `${prod.nama_produk} ${prod.sku} ${prod.merek} ${prod.nama_kategori}`
      .toLowerCase()
      .includes(keyword);
  });

  async function handleDelete(product) {
    const setuju = window.confirm(
      `Hapus permanen produk ${product.nama_produk} (${product.sku})? Produk yang sudah memiliki stok atau transaksi tidak dapat dihapus.`,
    );
    if (!setuju) return;

    setDeletingId(product.id_produk);
    setErrorMsg("");
    setNotice("");
    try {
      await onDeleteProduct(product.id_produk);
      setNotice(
        `Produk ${product.nama_produk} (${product.sku}) berhasil dihapus.`,
      );
    } catch (err) {
      setErrorMsg(err.message || "Gagal menghapus produk.");
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div className="owner-section">
      <div className="owner-header-block">
        <div className="workspace-accent" />
        <p className="eyebrow">KELOLA PRODUK</p>
        <h1>Katalog yang rapi dimulai dari datanya.</h1>
        <p className="muted">
          Kategori, merek, harga, status, dan rentang usia disimpan langsung di
          database.
        </p>
      </div>

      <div className="owner-toolbar">
        <div className="owner-field" style={{ maxWidth: "340px" }}>
          <label htmlFor="search-product">Cari produk</label>
          <input
            id="search-product"
            type="search"
            placeholder="Nama mainan, merek, atau SKU"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>

        <label className="owner-field" style={{ maxWidth: "200px" }}>
          Status
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="">Semua status</option>
            <option value="Dijual">Dijual</option>
            <option value="Tidak Dijual">Tidak Dijual</option>
          </select>
        </label>

        <button
          type="button"
          className="button"
          onClick={() => go("/internal/owner/produk/tambah")}
        >
          Tambah produk
        </button>
      </div>

      {notice && (
        <div className="owner-callout owner-callout-success" role="status">
          <strong>Berhasil</strong>
          {notice}
        </div>
      )}

      {errorMsg && (
        <div className="owner-callout staff-callout-danger" role="alert">
          <strong>Tidak dapat menghapus produk</strong>
          {errorMsg}
        </div>
      )}

      <div className="dashboard-table">
        <table>
          <thead>
            <tr>
              <th>SKU</th>
              <th>Produk</th>
              <th>Harga jual</th>
              <th>Rentang usia</th>
              <th>Status</th>
              <th>Aksi</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((prod) => (
              <tr key={prod.id_produk}>
                <td>
                  <strong>{prod.sku}</strong>
                </td>
                <td>
                  <strong>{prod.nama_produk}</strong>
                  <div className="small muted">
                    {prod.merek} · {prod.nama_kategori}
                  </div>
                </td>
                <td>{formatRupiah(prod.harga_jual)}</td>
                <td>{formatRentangUsia(prod.rentang_usia)}</td>
                <td>
                  <StatusBadge value={prod.status_produk} />
                </td>
                <td>
                  <div className="owner-actions-row" style={{ margin: 0 }}>
                    <button
                      type="button"
                      className="button button-outline"
                      onClick={() =>
                        go(`/internal/owner/produk/ubah/${prod.id_produk}`)
                      }
                    >
                      Ubah
                    </button>
                    <button
                      type="button"
                      className="button button-outline"
                      disabled={deletingId === prod.id_produk}
                      onClick={() => handleDelete(prod)}
                    >
                      {deletingId === prod.id_produk ? "Menghapus..." : "Hapus"}
                    </button>
                  </div>
                </td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={6} className="muted">
                  Produk tidak ditemukan.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="dashboard-mobile-cards">
        {filtered.map((prod) => (
          <article key={prod.id_produk}>
            <h3>{prod.nama_produk}</h3>
            <p>
              SKU: {prod.sku} · {formatRupiah(prod.harga_jual)}
            </p>
            <p>Rentang usia: {formatRentangUsia(prod.rentang_usia)}</p>
            <p>
              <StatusBadge value={prod.status_produk} />
            </p>
            <div className="owner-actions-row">
              <button
                type="button"
                className="button button-outline"
                onClick={() =>
                  go(`/internal/owner/produk/ubah/${prod.id_produk}`)
                }
              >
                Ubah
              </button>
              <button
                type="button"
                className="button button-outline"
                disabled={deletingId === prod.id_produk}
                onClick={() => handleDelete(prod)}
              >
                Hapus
              </button>
            </div>
          </article>
        ))}
      </div>

      <div className="owner-callout">
        <strong>Mengubah harga produk</strong>
        Harga baru berlaku untuk transaksi berikutnya. Harga pada nota yang
        sudah selesai tetap mengikuti catatan transaksi.
      </div>
    </div>
  );
}

/* 7. FORMULIR PRODUK (TERHUBUNG KE POST/PATCH /api/internal/produk) */
export function OwnerProductFormView({
  product,
  ageRanges,
  isCreate,
  onSaveProduct,
  go,
}) {
  const [form, setForm] = useState(
    isCreate || !product
      ? {
          sku: "",
          nama_produk: "",
          merek: "",
          nama_kategori: "",
          jenis_kelamin_sasaran: "Semua",
          harga_jual: "",
          status_produk: "Dijual",
          id_rentang_usia: "",
        }
      : {
          id_produk: product.id_produk,
          sku: product.sku,
          nama_produk: product.nama_produk,
          merek: product.merek,
          nama_kategori: product.nama_kategori,
          jenis_kelamin_sasaran: product.jenis_kelamin_sasaran || "Semua",
          harga_jual: String(Number(product.harga_jual)),
          status_produk: product.status_produk || "Dijual",
          id_rentang_usia: String(product.rentang_usia?.id_rentang_usia ?? ""),
        },
  );
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [savedNotice, setSavedNotice] = useState("");

  if (!isCreate && !product) {
    return (
      <div className="owner-section">
        <div className="owner-callout staff-callout-danger" role="alert">
          <strong>Produk tidak ditemukan</strong>
          Pilih produk dari daftar produk terlebih dahulu untuk mengubahnya.
        </div>
        <div className="owner-actions-row">
          <button
            type="button"
            className="button button-outline"
            onClick={() => go("/internal/owner/produk")}
          >
            Kembali ke daftar produk
          </button>
        </div>
      </div>
    );
  }

  const updateField = (key) => (e) => {
    setSavedNotice("");
    setErrorMsg("");
    setForm((prev) => ({ ...prev, [key]: e.target.value }));
  };

  async function handleSubmit(e) {
    e.preventDefault();
    if (saving) return;

    const skuClean = form.sku.trim().toUpperCase();
    if (isCreate && !/^[A-Z]{2,4}-\d{3}$/.test(skuClean)) {
      setErrorMsg(
        "Format SKU harus 2–4 huruf kapital, tanda hubung, lalu 3 digit (contoh: GP-013).",
      );
      return;
    }

    const harga = Number(form.harga_jual);
    if (form.harga_jual === "" || Number.isNaN(harga) || harga < 0) {
      setErrorMsg("Harga jual harus berupa angka 0 atau lebih.");
      return;
    }

    if (!form.id_rentang_usia) {
      setErrorMsg("Pilih rentang usia produk.");
      return;
    }

    setSaving(true);
    setErrorMsg("");
    try {
      const saved = await onSaveProduct({
        ...form,
        sku: skuClean,
        nama_produk: form.nama_produk.trim(),
        merek: form.merek.trim(),
        nama_kategori: form.nama_kategori.trim(),
      });
      setSavedNotice(
        isCreate
          ? `Produk ${saved.nama_produk} (${saved.sku}) berhasil disimpan ke database.`
          : `Perubahan produk ${saved.nama_produk} (${saved.sku}) tersimpan ke database.`,
      );
      if (isCreate) {
        go("/internal/owner/produk");
      }
    } catch (err) {
      setErrorMsg(err.message || "Gagal menyimpan produk.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="owner-section">
      <div className="owner-header-block">
        <div className="workspace-accent" />
        <p className="eyebrow">DATA PRODUK</p>
        <h1>
          {isCreate ? "Tambah produk baru" : `Ubah ${product.nama_produk}`}
        </h1>
        <p className="muted">
          Perubahan langsung tersimpan ke tabel produk di database.
        </p>
      </div>

      <form className="owner-card" onSubmit={handleSubmit}>
        <div className="owner-form-grid">
          <div className="owner-field owner-form-full">
            <label htmlFor="prod-name">Nama produk</label>
            <input
              id="prod-name"
              value={form.nama_produk}
              onChange={updateField("nama_produk")}
              maxLength={150}
              placeholder="Contoh: MG 1/100 Nu Gundam Ver.Ka"
              required
            />
          </div>

          <div className="owner-field">
            <label htmlFor="prod-sku">SKU</label>
            <input
              id="prod-sku"
              value={form.sku}
              onChange={updateField("sku")}
              maxLength={50}
              placeholder="GP-013"
              readOnly={!isCreate}
              required
            />
            {!isCreate && (
              <span className="small muted">
                SKU dikunci karena menjadi acuan nama berkas gambar produk.
              </span>
            )}
          </div>

          <div className="owner-field">
            <label htmlFor="prod-brand">Merek</label>
            <input
              id="prod-brand"
              value={form.merek}
              onChange={updateField("merek")}
              maxLength={100}
              placeholder="Bandai"
              required
            />
          </div>

          <div className="owner-field">
            <label htmlFor="prod-cat">Kategori</label>
            <input
              id="prod-cat"
              value={form.nama_kategori}
              onChange={updateField("nama_kategori")}
              maxLength={100}
              placeholder="Model Kit"
              required
            />
          </div>

          <div className="owner-field">
            <label htmlFor="prod-target">Target produk</label>
            <select
              id="prod-target"
              value={form.jenis_kelamin_sasaran}
              onChange={updateField("jenis_kelamin_sasaran")}
            >
              <option value="Semua">Semua</option>
              <option value="Laki-laki">Laki-laki</option>
              <option value="Perempuan">Perempuan</option>
            </select>
          </div>

          <div className="owner-field">
            <label htmlFor="prod-price">Harga jual (Rp)</label>
            <input
              id="prod-price"
              type="number"
              min="0"
              step="0.01"
              value={form.harga_jual}
              onChange={updateField("harga_jual")}
              placeholder="350000"
              required
            />
          </div>

          {!isCreate && (
            <div className="owner-field">
              <label htmlFor="prod-status">Status produk</label>
              <select
                id="prod-status"
                value={form.status_produk}
                onChange={updateField("status_produk")}
              >
                <option value="Dijual">Dijual</option>
                <option value="Tidak Dijual">Tidak Dijual</option>
              </select>
            </div>
          )}

          <div className="owner-field owner-form-full">
            <label htmlFor="prod-age">Rentang usia</label>
            <select
              id="prod-age"
              value={form.id_rentang_usia}
              onChange={updateField("id_rentang_usia")}
              required
            >
              <option value="">Pilih rentang usia</option>
              {ageRanges.map((rentang) => (
                <option
                  key={rentang.id_rentang_usia}
                  value={rentang.id_rentang_usia}
                >
                  {formatRentangUsia(rentang)}
                </option>
              ))}
            </select>
          </div>
        </div>

        {errorMsg && (
          <div
            className="owner-callout staff-callout-danger"
            role="alert"
            style={{ marginTop: "16px" }}
          >
            <strong>Gagal menyimpan produk</strong>
            {errorMsg}
          </div>
        )}

        {savedNotice && (
          <div
            className="owner-callout owner-callout-success"
            role="status"
            style={{ marginTop: "16px" }}
          >
            <strong>Tersimpan</strong>
            {savedNotice}
          </div>
        )}

        <div className="owner-actions-row" style={{ marginTop: "20px" }}>
          <button type="submit" className="button" disabled={saving}>
            {saving ? "Menyimpan..." : "Simpan produk"}
          </button>
          <button
            type="button"
            className="button button-outline"
            disabled={saving}
            onClick={() => go("/internal/owner/produk")}
          >
            Kembali ke daftar produk
          </button>
        </div>
      </form>
    </div>
  );
}

/* 8. PENGGUNA INTERNAL & MATRIKS AKSES SESUAI KONTRAK_API.MD */
const ACCESS_MATRIX = [
  ["Katalog & cek stok toko", "Ya", "Ya", "Ya", "Ya"],
  ["Kelola member (daftar, nonaktifkan, hapus)", "—", "Ya", "—", "Ya"],
  ["Buat, ubah & selesaikan nota", "—", "Toko sendiri", "—", "Baca saja"],
  ["Tambah, ubah & hapus produk", "—", "—", "Ya", "Ya"],
  ["Perbarui persediaan", "—", "—", "Lokasi sendiri", "Semua lokasi"],
  ["Lima laporan analitis usaha", "—", "—", "—", "Ya"],
];

export function OwnerAccessView({ pengguna }) {
  return (
    <div className="owner-section">
      <div className="owner-header-block">
        <div className="workspace-accent" />
        <p className="eyebrow">PENGGUNA INTERNAL & AKSES</p>
        <h1>Setiap akun punya ruang kerjanya.</h1>
        <p className="muted">
          Peran dan lokasi penempatan diverifikasi langsung oleh backend dari
          token sesi.
        </p>
      </div>

      {pengguna && (
        <div className="owner-callout">
          <strong>Sesi aktif saat ini</strong>
          {pengguna.nama_lengkap} · {pengguna.jabatan} · Peran:{" "}
          <code>{pengguna.peran_akses}</code> · Cakupan: Semua lokasi.
        </div>
      )}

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

      <p className="small muted">
        Pengelolaan akun pengguna internal dilakukan langsung melalui database
        dan skrip <code>atur_password.py</code> sesuai cakupan API saat ini.
      </p>
    </div>
  );
}
