export default function InternalSidebar({ design, onAction }) {
  return <aside className="internal-sidebar"><a className="footer-brand" href="#/">Kidz Station</a><span className="role-badge">{design.role}</span>
    <nav aria-label="Navigasi pratinjau internal">{design.nav.map((name, i) => <button key={name} className={i === 0 ? 'selected' : ''} aria-current={i === 0 ? 'page' : undefined} onClick={() => onAction(name)}>{name}</button>)}</nav>
    <a className="button button-outline" href="#/internal/login">Keluar</a>
  </aside>;
}
