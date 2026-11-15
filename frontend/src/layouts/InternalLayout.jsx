import InternalSidebar from "../components/navigation/InternalSidebar.jsx";

// Layout ini hanya dipakai rute pratinjau Figma, bukan bukti autentikasi.
export default function InternalLayout({ design, onAction, children }) {
  return (
    <div className="internal-layout">
      <InternalSidebar design={design} onAction={onAction} />
      <div className="internal-body">
        <header className="internal-header">
          <strong className="desktop-label">
            {design.role} · {design.scope}
          </strong>
          <a className="mobile-label" href="#/">
            Kidz Station
          </a>
          <span>Data simulasi</span>
        </header>
        <nav className="internal-mobile-nav" aria-label="Navigasi pratinjau">
          {design.nav.slice(0, 3).map((name) => (
            <button
              className="button button-outline"
              key={name}
              onClick={() => onAction(name)}
            >
              {name}
            </button>
          ))}
        </nav>
        <main className="workspace">{children}</main>
      </div>
    </div>
  );
}
