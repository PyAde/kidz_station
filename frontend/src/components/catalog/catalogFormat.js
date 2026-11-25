// Format tampilan untuk data katalog dari API publik.

const rupiah = new Intl.NumberFormat("id-ID", {
  style: "currency",
  currency: "IDR",
  maximumFractionDigits: 0,
});

// harga_jual dikirim API sebagai teks desimal, misalnya "65000.00".
export const formatRupiah = (harga) => rupiah.format(Number(harga));

// usia_akhir null berarti tanpa batas atas.
export const labelUsia = ({ usia_awal, usia_akhir }) =>
  usia_akhir == null
    ? `${usia_awal}+ tahun`
    : `${usia_awal}–${usia_akhir} tahun`;

export const labelStok = (jumlah) =>
  jumlah > 0 ? `${jumlah} tersedia di toko` : "Stok habis di toko";
