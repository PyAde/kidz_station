// Akses API publik katalog (hanya baca, tanpa login) melalui apiClient.
import { ambilJson } from "./apiClient.js";

const BASE = "/api/publik";

// umur kosong/undefined berarti tanpa filter usia.
export function ambilDaftarProduk(umur, options) {
  const query =
    umur === undefined || umur === null || umur === ""
      ? ""
      : `?${new URLSearchParams({ umur: String(umur) })}`;
  return ambilJson(`${BASE}/produk${query}`, options);
}

// Melempar ApiError dengan status 404 jika produk tidak ada atau tidak dijual.
export function ambilDetailProduk(id, options) {
  return ambilJson(`${BASE}/produk/${encodeURIComponent(id)}`, options);
}

// Toko aktif (jenis Toko); gudang tidak ikut. Tanpa koordinat.
export function ambilDaftarToko(options) {
  return ambilJson(`${BASE}/lokasi`, options);
}

export function ambilRentangUsia(options) {
  return ambilJson(`${BASE}/rentang-usia`, options);
}
