// Tempat berbagi status akun internal dan peran dari backend kepada bagian frontend yang memerlukannya.
// Kerangka ini belum menyediakan sesi, autentikasi, atau perlindungan akses.

import { createContext, useContext, useState } from "react";
import { login } from "../services/authService.js";

export const PORTAL = {
  owner: { path: "/internal/owner", label: "Owner", menu: "Laporan" },
  karyawan: { path: "/internal/karyawan", label: "Pegawai toko", menu: "Kasir" },
  staff: { path: "/internal/staff", label: "Staf persediaan", menu: "Persediaan" },
};

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [sesi, setSesi] = useState(null);

  async function masuk(namaLogin, password) {
    const hasil = await login({ nama_login: namaLogin.trim(), password });
    const peran = hasil?.pengguna?.peran_akses;

    if (!Object.hasOwn(PORTAL, peran)) {
      throw new Error("Akun ini belum memiliki akses ke portal.");
    }

    setSesi(hasil);
    return PORTAL[peran].path;
  }

  function keluar() {
    setSesi(null);
    window.location.replace("#/internal/login");
  }

  return (
    <AuthContext.Provider value={{ sesi, masuk, keluar }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}