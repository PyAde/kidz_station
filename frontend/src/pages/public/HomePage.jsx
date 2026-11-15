import { useEffect } from "react";
import Rx78Visual from "../../components/visuals/Rx78Visual.jsx";
import BaliMap from "../../components/visuals/BaliMap.jsx";
import storefront from "../../assets/interactive/storefront.svg";
import robot from "../../assets/interactive/robot.svg";
import rocket from "../../assets/interactive/rocket-launch.svg";
import puzzle from "../../assets/interactive/puzzle-piece.svg";
import "../../styles/interactive-home.css";

function moveTo(id) {
  document
    .getElementById(id)
    ?.scrollIntoView({
      behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "auto"
        : "smooth",
      block: "start",
    });
}
function SectionLink({ target, children, ...props }) {
  return (
    <a
      {...props}
      href={"#/?bagian=" + target}
      onClick={(event) => {
        event.preventDefault();
        moveTo(target);
      }}
    >
      {children}
    </a>
  );
}
function CatalogLink({ children, ...props }) {
  return (
    <a {...props} href="#/katalog">
      {children}
    </a>
  );
}

export default function HomePage() {
  useEffect(() => {
    const part = new URLSearchParams(location.hash.split("?")[1] || "").get(
      "bagian",
    );
    if (["beranda", "kategori", "lokasi"].includes(part)) moveTo(part);
  }, []);
  return (
    <div className="interactive-home" id="beranda" data-figma-node="362:3086">
      <a
        className="skip-link"
        href="#/?bagian=landing-content"
        onClick={(event) => {
          event.preventDefault();
          document.getElementById("landing-content").focus();
        }}
      >
        Lewati ke konten
      </a>
      <div className="announcement">
        Dunia kecil. Petualangan besar.{" "}
        <SectionLink target="lokasi">
          Temukan toko di Bali <span aria-hidden="true">↗</span>
        </SectionLink>
      </div>
      <header>
        <nav className="wrap" aria-label="Navigasi pelanggan">
          <SectionLink target="beranda" className="logo">
            Kidz Station
          </SectionLink>
          <div className="navlinks">
            <SectionLink target="kategori">Jelajahi mainan</SectionLink>
            <SectionLink target="lokasi">Lokasi toko</SectionLink>
            <CatalogLink className="button compact catalog">
              Buka katalog <span aria-hidden="true">↗</span>
            </CatalogLink>
          </div>
        </nav>
      </header>
      <main id="landing-content" tabIndex="-1">
        <section className="hero wrap" aria-labelledby="welcome-title">
          <Rx78Visual />
          <div className="copy">
            <div className="eyebrow">TEMPAT IDE BESAR MULAI BERMAIN</div>
            <h1 id="welcome-title">
              kidz<span>_</span>station
            </h1>
            <h2>
              Temukan favoritmu.
              <br />
              Mulai petualangan baru.
            </h2>
            <p className="intro">
              Robot impian, teman bermain, atau tantangan baru? Ada keseruan
              untuk setiap rasa ingin tahu.
            </p>
            <div className="buttons">
              <CatalogLink className="button">
                Jelajahi mainan <span aria-hidden="true">↗</span>
              </CatalogLink>
              <SectionLink className="button secondary" target="lokasi">
                Temukan toko
              </SectionLink>
            </div>
            <div className="hero-note">
              <img src={storefront} alt="" />
              <p>
                <b>Pilih online. Rasakan serunya di toko.</b>
                <br />
                Cek stok sebelum datang, bayar langsung di kasir.
              </p>
            </div>
            <div className="quick-tags">
              <span>Model kit</span>
              <span>Action figure</span>
              <span>Teman bermain</span>
            </div>
          </div>
        </section>
        <section
          className="discover"
          id="kategori"
          aria-labelledby="discover-title"
        >
          <div className="wrap">
            <div className="section-heading">
              <div>
                <div className="eyebrow">PILIH DUNIAMU</div>
                <h2 id="discover-title">Hari ini, mau main apa?</h2>
              </div>
              <CatalogLink className="text-link catalog">
                Jelajahi katalog <span aria-hidden="true">↗</span>
              </CatalogLink>
            </div>
            <div className="category-grid">
              {[
                [robot, "Rakit imajinasimu", "Model kit & konstruksi"],
                [rocket, "Mulai petualangan", "Action figure & kendaraan"],
                [puzzle, "Tumbuh sambil main", "Boneka & permainan edukatif"],
              ].map(([icon, title, subtitle]) => (
                <CatalogLink className="category" key={title}>
                  <img src={icon} alt="" />
                  <span>
                    <strong>{title}</strong>
                    <small>{subtitle}</small>
                  </span>
                  <span className="go" aria-hidden="true">
                    ↗
                  </span>
                </CatalogLink>
              ))}
            </div>
            <p className="category-note">
              Temukan kategori-kategori ini di katalog mainan.
            </p>
          </div>
        </section>
        <section className="how wrap" aria-label="Cara berbelanja">
          {[
            [
              "Temukan yang kamu suka",
              "Jelajahi katalog dan pilih mainan favorit.",
            ],
            ["Cek stok per toko", "Ketersediaan bisa berbeda di setiap toko."],
            [
              "Datang, lalu mulai bermain",
              "Pembelian dan pembayaran langsung di kasir.",
            ],
          ].map(([title, description], i) => (
            <article key={title}>
              <span className="step">0{i + 1}</span>
              <div>
                <h3>{title}</h3>
                <p>{description}</p>
              </div>
            </article>
          ))}
        </section>
        <section id="lokasi" className="stores" aria-labelledby="stores-title">
          <div className="wrap">
            <div className="section-heading">
              <div>
                <div className="eyebrow">
                  PETUALANGAN BERIKUTNYA ADA DI DEKATMU
                </div>
                <h2 id="stores-title">Temukan toko di Bali.</h2>
                <p>
                  Jelajahi pulau, pilih lokasi, lalu rencanakan kunjunganmu.
                </p>
              </div>
              <span className="map-badge">BALI, INDONESIA</span>
            </div>
            <BaliMap />
            <div className="visit-note">
              <img src={storefront} alt="" />
              <div>
                <b>Sudah punya mainan incaran?</b>
                <p>Cek ketersediaan di katalog sebelum berangkat.</p>
              </div>
              <CatalogLink className="text-link catalog">
                Buka katalog <span aria-hidden="true">↗</span>
              </CatalogLink>
            </div>
          </div>
        </section>
      </main>
      <footer>
        <div className="wrap footer-row">
          <div>
            <SectionLink className="logo" target="beranda">
              Kidz Station
            </SectionLink>
            <p>Temukan. Mainkan. Ceritakan.</p>
          </div>
          <p>
            Proyek akademik · Harga dan stok pada katalog merupakan simulasi.
            <br />
            Lokasi cabang dan alamat lengkap masih perlu dikonfirmasi.
          </p>
          <SectionLink target="beranda">Kembali ke atas ↑</SectionLink>
        </div>
      </footer>
    </div>
  );
}
