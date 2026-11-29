// Akses API laporan Owner (No. 13) dan baca detail nota (No. 11)
// sesuai docs/KONTRAK_API.md bagian 4 dan 5.

import { ambilJson } from "./apiClient.js";

function buatQuery(params) {
  const qs = new URLSearchParams();
  Object.entries(params).forEach(([kunci, nilai]) => {
    if (nilai !== undefined && nilai !== null && nilai !== "") {
      qs.set(kunci, String(nilai));
    }
  });
  const teks = qs.toString();
  return teks ? `?${teks}` : "";
}

export async function ambilProdukTerlaris({
  batas = 5,
  id_lokasi,
  dari,
  sampai,
  signal,
} = {}) {
  const query = buatQuery({ batas, id_lokasi, dari, sampai });
  return ambilJson(`/api/internal/laporan/produk-terlaris${query}`, { signal });
}

export async function ambilLaporanPenjualan({
  per = "hari",
  id_lokasi,
  dari,
  sampai,
  signal,
} = {}) {
  const query = buatQuery({ per, id_lokasi, dari, sampai });
  return ambilJson(`/api/internal/laporan/penjualan${query}`, { signal });
}

export async function ambilLaporanKategori({
  id_lokasi,
  dari,
  sampai,
  signal,
} = {}) {
  const query = buatQuery({ id_lokasi, dari, sampai });
  return ambilJson(`/api/internal/laporan/kategori${query}`, { signal });
}

export async function ambilStokMenipis({ id_lokasi, signal } = {}) {
  const query = buatQuery({ id_lokasi });
  return ambilJson(`/api/internal/laporan/stok-menipis${query}`, { signal });
}

export async function ambilLaporanPegawai({
  id_lokasi,
  dari,
  sampai,
  signal,
} = {}) {
  const query = buatQuery({ id_lokasi, dari, sampai });
  return ambilJson(`/api/internal/laporan/pegawai${query}`, { signal });
}

export async function ambilSemuaLaporanOwner({
  per = "hari",
  batas = 5,
  id_lokasi,
  dari,
  sampai,
  signal,
} = {}) {
  const [produkTerlaris, penjualan, kategori, stokMenipis, pegawai] =
    await Promise.all([
      ambilProdukTerlaris({ batas, id_lokasi, dari, sampai, signal }),
      ambilLaporanPenjualan({ per, id_lokasi, dari, sampai, signal }),
      ambilLaporanKategori({ id_lokasi, dari, sampai, signal }),
      ambilStokMenipis({ id_lokasi, signal }),
      ambilLaporanPegawai({ id_lokasi, dari, sampai, signal }),
    ]);

  return { produkTerlaris, penjualan, kategori, stokMenipis, pegawai };
}

// Owner boleh membaca detail nota dari semua lokasi (baca saja).
export async function ambilDetailTransaksi(idTransaksi, { signal } = {}) {
  return ambilJson(`/api/internal/transaksi/${idTransaksi}`, { signal });
}
