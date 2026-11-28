// Komunikasi autentikasi internal melalui apiClient sesuai docs/KONTRAK_API.md bagian 1.
// AuthContext menyimpan hasilnya di sessionStorage dan memulihkannya lewat /api/auth/saya.

import { ambilJson } from "./apiClient.js";

const MODE_DEMO =
  import.meta.env.DEV && import.meta.env.VITE_AUTH_MOCK === "true";

const AKUN_DEMO = {
  "owner.demo": [1, "Owner Demo", "owner", null],
  "kasir.demo": [2, "Kasir Demo", "karyawan", 1],
  "staff.demo": [3, "Staf Demo", "staff", 1],
};

export async function login({ nama_login, password }) {
  if (MODE_DEMO) {
    if (!Object.hasOwn(AKUN_DEMO, nama_login) || password !== "demo-kidz") {
      throw new Error("Nama pengguna atau kata sandi tidak sesuai.");
    }

    const [id_pengguna, nama_lengkap, peran_akses, id_lokasi] =
      AKUN_DEMO[nama_login];

    return {
      access_token: null,
      token_type: "bearer",
      simulasi: true,
      pengguna: {
        id_pengguna,
        nama_lengkap,
        jabatan: "Demo",
        peran_akses,
        id_lokasi,
      },
    };
  }

  const hasil = await ambilJson("/api/auth/login", {
    method: "POST",
    json: { nama_login, password },
  });

  if (typeof hasil?.access_token !== "string" || !hasil.access_token) {
    throw new Error("API login tidak mengembalikan token sesi.");
  }
  return hasil;
}

// Token diambil apiClient dari sesi tersimpan. 401 berarti token tidak sah/kedaluwarsa.
export async function ambilPenggunaSaya({ signal } = {}) {
  return ambilJson("/api/auth/saya", { signal });
}
