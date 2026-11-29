import "./OwnerAnalytics.css";

const rupiah = new Intl.NumberFormat("id-ID", {
  style: "currency",
  currency: "IDR",
  maximumFractionDigits: 0,
});

function formatRupiah(nilai) {
  return rupiah.format(Number(nilai || 0));
}

function ReportTable({
  title,
  headers,
  rows,
  empty,
  numericFrom,
  stock = false,
}) {
  const cardClass = stock
    ? "owner-analytics__card owner-analytics__card--stock"
    : "owner-analytics__card";

  return (
    <section className={cardClass}>
      <h3 className="owner-analytics__card-title">{title}</h3>

      {rows.length === 0 ? (
        <p className="owner-analytics__empty">{empty}</p>
      ) : (
        <div
          className="owner-analytics__scroll"
          role="region"
          aria-label={title}
          tabIndex={0}
        >
          <table aria-label={title}>
            <thead>
              <tr>
                {headers.map((header, index) => (
                  <th
                    key={header}
                    scope="col"
                    className={index >= numericFrom ? "is-numeric" : undefined}
                  >
                    {header}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row, index) => (
                <tr key={index}>
                  {row.map((cell, column) => (
                    <td
                      key={headers[column]}
                      className={
                        column >= numericFrom ? "is-numeric" : undefined
                      }
                    >
                      {cell}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

export default function OwnerAnalytics({
  laporan,
  lokasiLabel,
  periodeLabel,
  per = "hari",
  namaLokasiById,
  loading,
}) {
  const produkTerlaris = laporan?.produkTerlaris ?? [];
  const penjualan = laporan?.penjualan ?? [];
  const kategori = laporan?.kategori ?? [];
  const pegawai = laporan?.pegawai ?? [];
  const stokMenipis = laporan?.stokMenipis ?? [];

  const noSales = loading
    ? "Memuat data laporan..."
    : "Belum ada transaksi selesai untuk filter yang dipilih.";

  const noStock = loading
    ? "Memuat data stok..."
    : "Tidak ada rak yang mencapai batas minimum di lokasi ini.";

  return (
    <section
      className="owner-analytics"
      aria-labelledby="owner-analytics-title"
    >
      <header className="owner-analytics__header">
        <div>
          <h2 id="owner-analytics-title">Lima laporan analitis</h2>
          <p>
            {lokasiLabel} · {periodeLabel}
          </p>
        </div>
      </header>

      <div className="owner-analytics__grid">
        <ReportTable
          title="1. Produk terlaris"
          headers={["SKU", "Produk", "Unit terjual", "Penjualan kotor"]}
          numericFrom={2}
          rows={produkTerlaris.map((item) => [
            item.sku,
            item.nama_produk,
            item.jumlah_terjual,
            formatRupiah(item.penjualan_kotor),
          ])}
          empty={noSales}
        />

        <ReportTable
          title={
            per === "bulan"
              ? "2. Penjualan bersih per bulan"
              : "2. Penjualan bersih per hari"
          }
          headers={["Periode", "Nota", "Penjualan bersih"]}
          numericFrom={1}
          rows={penjualan.map((item) => [
            item.periode,
            item.jumlah_transaksi,
            formatRupiah(item.penjualan_bersih),
          ])}
          empty={noSales}
        />

        <ReportTable
          title="3. Kategori dengan penjualan kotor tertinggi"
          headers={["Kategori", "Unit terjual", "Penjualan kotor"]}
          numericFrom={1}
          rows={kategori.map((item) => [
            item.nama_kategori,
            item.jumlah_terjual,
            formatRupiah(item.penjualan_kotor),
          ])}
          empty={noSales}
        />

        <ReportTable
          title="4. Transaksi dan penjualan per pegawai"
          headers={["Pegawai", "Nota selesai", "Penjualan bersih"]}
          numericFrom={1}
          rows={pegawai.map((item) => [
            item.nama_lengkap,
            item.jumlah_transaksi,
            formatRupiah(item.penjualan_bersih),
          ])}
          empty={noSales}
        />

        <ReportTable
          title="5. Stok menipis saat ini"
          headers={["Lokasi", "SKU", "Produk", "Rak", "Siap jual", "Minimum"]}
          numericFrom={4}
          stock
          rows={stokMenipis.map((row) => [
            namaLokasiById(row.id_lokasi, row.kode_lokasi),
            row.sku,
            row.nama_produk,
            row.kode_rak,
            row.stok_tersedia,
            row.batas_stok_minimum,
          ])}
          empty={noStock}
        />
      </div>
    </section>
  );
}
