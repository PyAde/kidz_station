// Status sesi akun internal: login, pemulihan sesi lewat /api/auth/saya, dan logout.
// Peran di sini hanya mengatur tampilan rute; izin data tetap diperiksa backend dari token.

import { createContext, useContext, useEffect, useState } from "react";
import { aturPenanganTidakSah } from "../services/apiClient.js";
import { ambilPenggunaSaya, login } from "../services/authService.js";
import { bacaSesi, hapusSesi, simpanSesi } from "../services/sesiStorage.js";

export const PORTAL = {
  owner: { path: "/internal/owner", label: "Owner", menu: "Laporan" },
  karyawan: { path: "/internal/karyawan", label: "Pegawai toko", menu: "Kasir" },
  staff: { path: "/internal/staff", label: "Staf persediaan", menu: "Persediaan" },
};

const MODE_DEMO =
  import.meta.env.DEV && import.meta.env.VITE_AUTH_MOCK === "true";

const AuthContext = createContext(null);

function peranDikenal(pengguna) {
  return Object.hasOwn(PORTAL, pengguna?.peran_akses ?? "");
}

export function AuthProvider({ children }) {
  const [sesi, setSesi] = useState(null);
  // Benar selama token tersimpan sedang diperiksa, agar RequireAuth tidak
  // langsung mengarahkan ke halaman login saat halaman dimuat ulang.
  const [memulihkan, setMemulihkan] = useState(() => Boolean(bacaSesi()));

  function keluar() {
    hapusSesi();
    setSesi(null);
    window.location.replace("#/internal/login");
  }

  useEffect(() => {
    aturPenanganTidakSah(keluar);
    return () => aturPenanganTidakSah(null);
  }, []);

  useEffect(() => {
    const tersimpan = bacaSesi();
    if (!tersimpan) return;

    if (tersimpan.simulasi && MODE_DEMO && peranDikenal(tersimpan.pengguna)) {
      setSesi(tersimpan);
      setMemulihkan(false);
      return;
    }
    if (!tersimpan.access_token) {
      hapusSesi();
      setMemulihkan(false);
      return;
    }

    const controller = new AbortController();
    ambilPenggunaSaya({ signal: controller.signal })
      .then((pengguna) => {
        if (!peranDikenal(pengguna)) throw new Error("Peran tidak dikenal.");
        const pulih = { ...tersimpan, pengguna };
        simpanSesi(pulih);
        setSesi(pulih);
      })
      .catch((error) => {
        if (error.name === "AbortError") return;
        // Server tidak dapat dihubungi (0) atau error 5xx: sesi tersimpan dipakai
        // sementara; request internal berikutnya tetap diverifikasi backend.
        if (error.status === 0 || error.status >= 500) {
          if (peranDikenal(tersimpan.pengguna)) {
            setSesi(tersimpan);
            return;
          }
        }
        hapusSesi();
        setSesi(null);
      })
      .finally(() => {
        if (!controller.signal.aborted) setMemulihkan(false);
      });

    return () => controller.abort();
  }, []);

  async function masuk(namaLogin, password) {
    const hasil = await login({ nama_login: namaLogin.trim(), password });

    if (!peranDikenal(hasil?.pengguna)) {
      throw new Error("Akun ini belum memiliki akses ke portal.");
    }

    simpanSesi(hasil);
    setSesi(hasil);
    return PORTAL[hasil.pengguna.peran_akses].path;
  }

  return (
    <AuthContext.Provider value={{ sesi, memulihkan, masuk, keluar }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
