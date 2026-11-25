import InternalSidebar from "../components/navigation/InternalSidebar.jsx";
import "../styles/internal.css";

// Layout ini hanya dipakai rute pratinjau Figma, bukan bukti autentikasi.
export default function InternalLayout({
  design,
  onAction,
  activeNav,
  onLogout,
  status = "Data simulasi",
  children,
}) {
  const current = activeNav || design.nav[0];

  return (
    <div className="internal-layout">
      <InternalSidebar
        design={design}
        onAction={onAction}
        activeNav={current}
        onLogout={onLogout}
      />

      <div className="internal-body">
        <header className="internal-header">
          <strong className="desktop-label">
            {design.role} · {design.scope}
          </strong>
          <a className="mobile-label" href="#/">
            Kidz Station
          </a>
          {status && <span>{status}</span>}
        </header>

        <nav
          className="internal-mobile-nav"
          aria-label={onLogout ? "Navigasi portal" : "Navigasi pratinjau"}
        >
          {design.nav.map((name) => (
            <button
              type="button"
              className={`button button-outline ${
                current === name ? "is-active" : ""
              }`}
              key={name}
              onClick={() => onAction(name)}
            >
              {name}
            </button>
          ))}

          {onLogout && (
            <button
              type="button"
              className="button button-outline"
              onClick={onLogout}
            >
              Keluar
            </button>
          )}
        </nav>

        <main className="workspace">{children}</main>
      </div>
    </div>
  );
}
