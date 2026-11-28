import { useAuth } from "../../context/AuthContext.jsx";

export default function InternalSidebar({
  design,
  onAction,
  activeNav,
  onLogout,
}) {
  const current = activeNav || design.nav[0];
  const auth = useAuth();

  return (
    <aside className="internal-sidebar">
      <a className="footer-brand" href="#/">
        Kidz Station
      </a>
      <span className="role-badge">{design.role}</span>

      <nav
        aria-label={
          onLogout ? "Navigasi portal internal" : "Navigasi pratinjau internal"
        }
      >
        {design.nav.map((name) => (
          <button
            key={name}
            type="button"
            className={current === name ? "selected" : ""}
            aria-current={current === name ? "page" : undefined}
            onClick={() => onAction(name)}
          >
            {name}
          </button>
        ))}
      </nav>

      {onLogout ? (
        <button
          type="button"
          className="button button-outline"
          onClick={onLogout}
        >
          Keluar
        </button>
      ) : (
        <a
          className="button button-outline"
          href="#/internal/login"
          onClick={
            auth?.sesi
              ? (event) => {
                  event.preventDefault();
                  auth.keluar();
                }
              : undefined
          }
        >
          Keluar
        </a>
      )}
    </aside>
  );
}