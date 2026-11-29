// Akses API produk dan persediaan internal sesuai docs/KONTRAK_API.md bagian 3.
// Token Authorization otomatis dikirim oleh apiClient untuk semua path /api/internal/*.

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

export async function ambilRentangUsia({ signal } = {}) {
  return ambilJson("/api/publik/rentang-usia", { signal });
}

export async function ambilLokasiPublik({ signal } = {}) {
  return ambilJson("/api/publik/lokasi", { signal });
}

export async function ambilDaftarProduk({ status, cari, signal } = {}) {
  const query = buatQuery({ status, cari });
  return ambilJson(`/api/internal/produk${query}`, { signal });
}

export async function tambahProduk(payload) {
  return ambilJson("/api/internal/produk", {
    method: "POST",
    json: {
      sku: payload.sku,
      nama_produk: payload.nama_produk,
      merek: payload.merek,
      nama_kategori: payload.nama_kategori,
      id_rentang_usia: Number(payload.id_rentang_usia),
      jenis_kelamin_sasaran: payload.jenis_kelamin_sasaran || "Semua",
      harga_jual: Number(payload.harga_jual).toFixed(2),
    },
  });
}

// SKU tidak boleh dikirim pada PATCH sesuai KONTRAK_API.md.
export async function ubahProduk(idProduk, payload) {
  const body = {};
  if (payload.nama_produk !== undefined) body.nama_produk = payload.nama_produk;
  if (payload.merek !== undefined) body.merek = payload.merek;
  if (payload.nama_kategori !== undefined) {
    body.nama_kategori = payload.nama_kategori;
  }
  if (payload.id_rentang_usia !== undefined) {
    body.id_rentang_usia = Number(payload.id_rentang_usia);
  }
  if (payload.jenis_kelamin_sasaran !== undefined) {
    body.jenis_kelamin_sasaran = payload.jenis_kelamin_sasaran;
  }
  if (payload.harga_jual !== undefined) {
    body.harga_jual = Number(payload.harga_jual).toFixed(2);
  }
  if (payload.status_produk !== undefined) {
    body.status_produk = payload.status_produk;
  }

  return ambilJson(`/api/internal/produk/${idProduk}`, {
    method: "PATCH",
    json: body,
  });
}

// Khusus peran owner; backend mengembalikan 204 No Content.
export async function hapusProduk(idProduk) {
  return ambilJson(`/api/internal/produk/${idProduk}`, {
    method: "DELETE",
  });
}

export async function ambilDaftarPersediaan({
  menipis,
  id_lokasi,
  signal,
} = {}) {
  const query = buatQuery({
    menipis: menipis === true ? "true" : undefined,
    id_lokasi,
  });
  return ambilJson(`/api/internal/persediaan${query}`, { signal });
}

export async function tambahPersediaan(payload) {
  const body = {
    id_produk: Number(payload.id_produk),
    kode_rak: payload.kode_rak.trim().toUpperCase(),
    stok_total: Number(payload.stok_total),
    stok_disisihkan: Number(payload.stok_disisihkan),
    batas_stok_minimum: Number(payload.batas_stok_minimum),
    biaya_rata_rata: Number(payload.biaya_rata_rata || 0).toFixed(4),
  };

  if (
    payload.id_lokasi !== undefined &&
    payload.id_lokasi !== null &&
    payload.id_lokasi !== ""
  ) {
    body.id_lokasi = Number(payload.id_lokasi);
  }

  return ambilJson("/api/internal/persediaan", {
    method: "POST",
    json: body,
  });
}

// PATCH persediaan hanya menerima tiga field stok sesuai KONTRAK_API.md.
export async function ubahPersediaan(idPersediaan, payload) {
  return ambilJson(`/api/internal/persediaan/${idPersediaan}`, {
    method: "PATCH",
    json: {
      stok_total: Number(payload.stok_total),
      stok_disisihkan: Number(payload.stok_disisihkan),
      batas_stok_minimum: Number(payload.batas_stok_minimum),
    },
  });
}
