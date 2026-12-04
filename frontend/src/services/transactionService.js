// Akses API Member (No. 8) dan Kasir/Transaksi (No. 11) melalui apiClient
// sesuai docs/KONTRAK_API.md bagian 2 dan 5.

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

/* ==================== MEMBER (No. 8) ==================== */

export async function ambilDaftarMember({
  batas = 50,
  offset = 0,
  signal,
} = {}) {
  const query = buatQuery({ batas, offset });
  return ambilJson(`/api/internal/member${query}`, { signal });
}

export async function cariMember(kataKunci, { signal } = {}) {
  const query = buatQuery({ kata_kunci: kataKunci.trim() });
  return ambilJson(`/api/internal/member/cari${query}`, { signal });
}

export async function tambahMember({
  nama_pelanggan,
  no_telepon,
  tanggal_lahir,
}) {
  return ambilJson("/api/internal/member", {
    method: "POST",
    json: {
      nama_pelanggan: nama_pelanggan.trim(),
      no_telepon: no_telepon.trim(),
      tanggal_lahir: tanggal_lahir ? tanggal_lahir : null,
    },
  });
}

// statusMember: "aktif" atau "nonaktif". Mengembalikan objek Member terbaru.
export async function ubahStatusMember(idPelanggan, statusMember) {
  return ambilJson(`/api/internal/member/${idPelanggan}/status`, {
    method: "PATCH",
    json: { status_member: statusMember },
  });
}

// 204 tanpa isi; 409 jika member sudah punya riwayat transaksi.
export async function hapusMember(idPelanggan) {
  return ambilJson(`/api/internal/member/${idPelanggan}`, {
    method: "DELETE",
  });
}

/* ==================== DATA PENDUKUNG KASIR ==================== */

export async function ambilProdukKasir({ cari, id_lokasi, signal } = {}) {
  const query = buatQuery({ cari, id_lokasi });
  return ambilJson(`/api/internal/kasir/produk${query}`, { signal });
}

export async function ambilDaftarPromo({ signal } = {}) {
  return ambilJson("/api/internal/promo", { signal });
}

export async function ambilMetodePembayaran({ signal } = {}) {
  return ambilJson("/api/internal/metode-pembayaran", { signal });
}

/* ==================== NOTA / TRANSAKSI (No. 11) ==================== */

export async function buatNotaDraft({ id_pelanggan = null } = {}) {
  return ambilJson("/api/internal/transaksi", {
    method: "POST",
    json: {
      id_pelanggan: id_pelanggan === null ? null : Number(id_pelanggan),
    },
  });
}

// Daftar nota ringkas dari server: { data: [NotaRingkas], total }.
// Karyawan otomatis dibatasi ke tokonya; id_lokasi hanya berlaku untuk owner.
export async function ambilDaftarNota({
  status,
  cari,
  id_lokasi,
  batas = 20,
  offset = 0,
  signal,
} = {}) {
  const params = new URLSearchParams({
    batas: String(batas),
    offset: String(offset),
  });
  if (status) params.set("status", status);
  if (cari && cari.trim()) params.set("cari", cari.trim());
  if (id_lokasi) params.set("id_lokasi", String(id_lokasi));
  return ambilJson(`/api/internal/transaksi?${params}`, { signal });
}

export async function ambilNota(idTransaksi, { signal } = {}) {
  return ambilJson(`/api/internal/transaksi/${idTransaksi}`, { signal });
}

export async function ubahMemberNota(idTransaksi, idPelanggan) {
  return ambilJson(`/api/internal/transaksi/${idTransaksi}`, {
    method: "PATCH",
    json: {
      id_pelanggan: idPelanggan === null ? null : Number(idPelanggan),
    },
  });
}

export async function tambahBarisNota(
  idTransaksi,
  { id_persediaan, jumlah, usia_pengguna, potongan_per_produk = 0 },
) {
  const body = {
    id_persediaan: Number(id_persediaan),
    jumlah: Number(jumlah),
    potongan_per_produk: Number(potongan_per_produk || 0).toFixed(2),
  };
  // Usia opsional: jika kosong, backend mengisi usia_awal rentang produk.
  if (usia_pengguna !== null && usia_pengguna !== undefined && usia_pengguna !== "") {
    body.usia_pengguna = Number(usia_pengguna);
  }
  return ambilJson(`/api/internal/transaksi/${idTransaksi}/baris`, {
    method: "POST",
    json: body,
  });
}

export async function ubahBarisNota(idTransaksi, noBaris, payload) {
  const body = {};
  if (payload.jumlah !== undefined) body.jumlah = Number(payload.jumlah);
  if (payload.potongan_per_produk !== undefined) {
    body.potongan_per_produk = Number(payload.potongan_per_produk || 0).toFixed(
      2,
    );
  }
  return ambilJson(`/api/internal/transaksi/${idTransaksi}/baris/${noBaris}`, {
    method: "PATCH",
    json: body,
  });
}

export async function hapusBarisNota(idTransaksi, noBaris) {
  return ambilJson(`/api/internal/transaksi/${idTransaksi}/baris/${noBaris}`, {
    method: "DELETE",
  });
}

export async function pasangPromoNota(idTransaksi, idPromo) {
  return ambilJson(`/api/internal/transaksi/${idTransaksi}/promo/${idPromo}`, {
    method: "PUT",
  });
}

export async function lepasPromoNota(idTransaksi, idPromo) {
  return ambilJson(`/api/internal/transaksi/${idTransaksi}/promo/${idPromo}`, {
    method: "DELETE",
  });
}

export async function selesaikanNota(
  idTransaksi,
  {
    gunakan_poin = false,
    poin_digunakan = 0,
    id_metode_pembayaran,
    uang_diterima = null,
    referensi_pembayaran = null,
  },
) {
  const gunakan = Boolean(gunakan_poin);
  return ambilJson(`/api/internal/transaksi/${idTransaksi}/selesaikan`, {
    method: "POST",
    json: {
      gunakan_poin: gunakan,
      poin_digunakan: gunakan ? Number(poin_digunakan || 0) : 0,
      id_metode_pembayaran: Number(id_metode_pembayaran),
      uang_diterima:
        uang_diterima !== null && uang_diterima !== ""
          ? Number(uang_diterima).toFixed(2)
          : null,
      referensi_pembayaran:
        referensi_pembayaran && referensi_pembayaran.trim()
          ? referensi_pembayaran.trim()
          : null,
    },
  });
}

export async function batalkanNota(idTransaksi) {
  return ambilJson(`/api/internal/transaksi/${idTransaksi}/batalkan`, {
    method: "POST",
  });
}
