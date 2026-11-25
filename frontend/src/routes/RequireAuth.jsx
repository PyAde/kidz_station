import { useEffect } from "react";
import { PORTAL, useAuth } from "../context/AuthContext.jsx";

export default function RequireAuth({ peran, children }) {
  const { sesi } = useAuth();

  useEffect(() => {
    if (!sesi) window.location.replace("#/internal/login");
  }, [sesi]);

  if (!sesi) return null;

  const peranAkun = sesi.pengguna.peran_akses;
  if (peranAkun !== peran) {
    return (
      <main className="empty-state">
        <h1>Akses ditolak</h1>
        <a className="button" href={`#${PORTAL[peranAkun].path}`}>
          Kembali ke portal
        </a>
      </main>
    );
  }

  return children;
}