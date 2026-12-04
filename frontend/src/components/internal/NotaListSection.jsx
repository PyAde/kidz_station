// Daftar nota dari GET /api/internal/transaksi, dipakai halaman karyawan dan owner.
// Karyawan otomatis dibatasi ke tokonya oleh backend; filter lokasi hanya untuk owner.

import { useEffect, useState } from "react";
import { ambilDaftarNota } from "../../services/transactionService.js";

const BATAS = 20;

const STATUS_OPTIONS = [
  { value: "", label: "Semua status" },
  { value: "draft", label: "Draft" },
  { value: "selesai", label: "Selesai" },
  { value: "dibatalkan", label: "Dibatalkan" },
];

const STATUS_TONE = { selesai: "success", dibatalkan: "danger", draft: "warning" };
const STATUS_LABEL = { selesai: "Selesai", dibatalkan: "Dibatalkan", draft: "Draft" };

function formatRupiah(nilai) {
  const angka = Number(nilai);
  return `Rp${Math.round(Number.isFinite(angka) ? angka : 0).toLocaleString("id-ID")}`;
}

function formatWaktu(iso) {
  const tanggal = new Date(iso);
  if (!iso || Number.isNaN(tanggal.getTime())) return iso || "—";
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(tanggal);
}

function labelPembeli(trx) {
  return trx.pelanggan
    ? `${trx.pelanggan.nama_pelanggan} (${trx.pelanggan.nomor_member})`
    : "Nonmember";
}

function StatusNota({ value }) {
  return (
    <span className={`status status-${STATUS_TONE[value] || "warning"}`}>
      {STATUS_LABEL[value] || value}
    </span>
  );
}

export default function NotaListSection({
  heading = "Daftar nota",
  locations = [],
  showLocation = false,
  initialStatus = "",
  onOpen,
  actionLabel = () => "Lihat detail",
}) {
  const [status, setStatus] = useState(initialStatus);
  const [idLokasi, setIdLokasi] = useState("");
  const [cariInput, setCariInput] = useState("");
  const [cari, setCari] = useState("");
  const [offset, setOffset] = useState(0);
  const [hasil, setHasil] = useState({ data: [], total: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [muatUlang, setMuatUlang] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError("");
    ambilDaftarNota({
      status,
      cari,
      id_lokasi: idLokasi ? Number(idLokasi) : undefined,
      batas: BATAS,
      offset,
      signal: controller.signal,
    })
      .then((respons) => setHasil(respons ?? { data: [], total: 0 }))
      .catch((err) => {
        if (err.name === "AbortError") return;
        setError(err.message || "Gagal memuat daftar nota.");
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [status, cari, idLokasi, offset, muatUlang]);

  function gantiFilter(setter) {
    return (event) => {
      setter(event.target.value);
      setOffset(0);
    };
  }

  function submitCari(event) {
    event.preventDefault();
    setCari(cariInput.trim());
    setOffset(0);
  }

  const { data, total } = hasil;
  const awal = total === 0 ? 0 : offset + 1;
  const akhir = offset + data.length;
  const toko = locations.filter((loc) => loc.jenis_lokasi !== "Gudang");
  const kolom = showLocation ? 8 : 7;

  return (
    <section>
      <h2 className="workspace-heading">{heading}</h2>

      <form className="owner-toolbar" onSubmit={submitCari}>
        <div className="owner-field" style={{ maxWidth: "260px" }}>
          <label htmlFor="nota-cari">Cari nomor nota</label>
          <input
            id="nota-cari"
            type="search"
            maxLength={30}
            placeholder="Contoh: TK01-20261110"
            value={cariInput}
            onChange={(event) => setCariInput(event.target.value)}
          />
        </div>
        <button type="submit" className="button button-outline">
          Cari
        </button>
        <div className="owner-field" style={{ maxWidth: "200px" }}>
          <label htmlFor="nota-status">Status</label>
          <select id="nota-status" value={status} onChange={gantiFilter(setStatus)}>
            {STATUS_OPTIONS.map((opsi) => (
              <option key={opsi.value} value={opsi.value}>
                {opsi.label}
              </option>
            ))}
          </select>
        </div>
        {showLocation && (
          <div className="owner-field" style={{ maxWidth: "240px" }}>
            <label htmlFor="nota-lokasi">Toko</label>
            <select id="nota-lokasi" value={idLokasi} onChange={gantiFilter(setIdLokasi)}>
              <option value="">Semua toko</option>
              {toko.map((loc) => (
                <option key={loc.id_lokasi} value={loc.id_lokasi}>
                  {loc.nama_lokasi}
                </option>
              ))}
            </select>
          </div>
        )}
      </form>

      {error && (
        <div className="owner-callout staff-callout-danger" role="alert">
          <strong>Gagal memuat daftar nota</strong>
          {error}
          <div className="owner-actions-row" style={{ marginTop: "8px" }}>
            <button
              type="button"
              className="button button-outline"
              onClick={() => setMuatUlang((n) => n + 1)}
            >
              Coba lagi
            </button>
          </div>
        </div>
      )}

      <div className="dashboard-table" aria-busy={loading}>
        <table>
          <thead>
            <tr>
              <th>Nomor nota</th>
              {showLocation && <th>Toko</th>}
              <th>Pembeli</th>
              <th>Dibuat oleh</th>
              <th>Barang</th>
              <th>Total bayar</th>
              <th>Status</th>
              <th>Aksi</th>
            </tr>
          </thead>
          <tbody>
            {loading && data.length === 0 ? (
              <tr>
                <td colSpan={kolom} className="muted">
                  Memuat daftar nota...
                </td>
              </tr>
            ) : data.length === 0 ? (
              <tr>
                <td colSpan={kolom} className="muted">
                  {status || cari || idLokasi
                    ? "Tidak ada nota yang cocok dengan filter."
                    : "Belum ada nota."}
                </td>
              </tr>
            ) : (
              data.map((trx) => (
                <tr key={trx.id_transaksi}>
                  <td>
                    <strong>{trx.nomor_nota}</strong>
                    <div className="small muted">
                      ID #{trx.id_transaksi} · {formatWaktu(trx.tanggal_transaksi)}
                    </div>
                  </td>
                  {showLocation && <td>{trx.nama_lokasi}</td>}
                  <td>{labelPembeli(trx)}</td>
                  <td>{trx.nama_pembuat}</td>
                  <td>{trx.jumlah_baris} baris</td>
                  <td>{formatRupiah(trx.total_bayar)}</td>
                  <td>
                    <StatusNota value={trx.status_transaksi} />
                  </td>
                  <td>
                    <button
                      type="button"
                      className="button button-outline"
                      onClick={() => onOpen(trx)}
                    >
                      {actionLabel(trx)}
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <div className="dashboard-mobile-cards">
        {data.map((trx) => (
          <article key={trx.id_transaksi}>
            <h3>{trx.nomor_nota}</h3>
            <p className="small muted">
              ID #{trx.id_transaksi} · {formatWaktu(trx.tanggal_transaksi)}
            </p>
            {showLocation && <p>Toko: {trx.nama_lokasi}</p>}
            <p>Pembeli: {labelPembeli(trx)}</p>
            <p>Dibuat oleh: {trx.nama_pembuat}</p>
            <p>
              {trx.jumlah_baris} baris · {formatRupiah(trx.total_bayar)}
            </p>
            <p>
              <StatusNota value={trx.status_transaksi} />
            </p>
            <button
              type="button"
              className="button button-outline"
              onClick={() => onOpen(trx)}
            >
              {actionLabel(trx)}
            </button>
          </article>
        ))}
      </div>

      <div className="owner-actions-row">
        <span className="small muted" aria-live="polite">
          {loading ? "Memuat..." : `Menampilkan ${awal}–${akhir} dari ${total} nota`}
        </span>
        <button
          type="button"
          className="button button-outline"
          disabled={loading || offset === 0}
          onClick={() => setOffset((nilai) => Math.max(0, nilai - BATAS))}
        >
          Sebelumnya
        </button>
        <button
          type="button"
          className="button button-outline"
          disabled={loading || akhir >= total}
          onClick={() => setOffset((nilai) => nilai + BATAS)}
        >
          Berikutnya
        </button>
      </div>

      <p className="small muted">
        Total bayar nota draft adalah perkiraan sebelum potongan poin; nota
        selesai memakai jumlah pembayaran yang tersimpan.
      </p>
    </section>
  );
}
