import PublicNavbar from "../components/navigation/PublicNavbar.jsx";

export default function PublicLayout({ compact = false, children }) {
  return (
    <>
      <a
        className="skip-link"
        href="#main-content"
        onClick={(e) => {
          e.preventDefault();
          document.getElementById("main-content")?.focus();
        }}
      >
        Lewati ke konten
      </a>
      <PublicNavbar compact={compact} />
      <main id="main-content" tabIndex="-1">
        {children}
      </main>
      <footer className="public-footer">
        <div className={`content-width ${compact ? "home-width" : ""}`}>
          <a className="footer-brand" href="#/">
            Kidz Station
          </a>
          <p>
            Proyek akademik · Harga, stok, dan lokasi merupakan simulasi dari
            desain.
          </p>
          <a className="internal-link" href="#/internal/login">
            Portal internal
          </a>
        </div>
      </footer>
    </>
  );
}
