import { useEffect } from "react";
import LoadingState from "../components/common/LoadingState.jsx";
import { PORTAL, useAuth } from "../context/AuthContext.jsx";

// Penjaga tampilan rute portal. Bukan mekanisme izin: backend tetap memeriksa token.
export default function RequireAuth({ peran, children }) {
  const { sesi, memulihkan } = useAuth();
  const peranAkun = sesi?.pengguna?.peran_akses;
  const tujuan = !sesi
    ? "#/internal/login"
    : peranAkun !== peran
      ? `#${PORTAL[peranAkun].path}`
      : null;

  useEffect(() => {
    if (!memulihkan && tujuan) window.location.replace(tujuan);
  }, [memulihkan, tujuan]);

  if (memulihkan) return <LoadingState />;
  if (tujuan) return null;
  return children;
}
