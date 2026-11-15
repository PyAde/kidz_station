import { useState } from "react";
import PublicNavbar from "../../components/navigation/PublicNavbar.jsx";
import AssetImage from "../../components/common/AssetImage.jsx";
import Icon from "../../components/common/Icons.jsx";
import illustration from "../../assets/images/hero/komik-login-terbaru.png";

export default function LoginPage() {
  const [visible, setVisible] = useState(false);
  const [message, setMessage] = useState("");
  return (
    <>
      <PublicNavbar compact auth />
      <main className="login-page" data-figma-node="143:2185">
        <AssetImage
          src={illustration}
          alt="Ilustrasi komik RX-78, Megazord, Millennium Falcon, dan Nissan R34"
          className="login-illustration"
          eager
        />
        <section className="login-form">
          <h1>
            Temukan mainan,
            <br />
            mulai keseruannya.
          </h1>
          <p>Akses kasir, persediaan, dan laporan toko.</p>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              setMessage(
                "Layanan login belum terhubung. Kredensial tidak dikirim atau disimpan.",
              );
            }}
          >
            <label>
              Nama login
              <input
                required
                autoComplete="username"
                name="nama_login"
                placeholder="Contoh: rani.denpasar"
              />
            </label>
            <label>
              Kata sandi
              <span className="password-input">
                <input
                  required
                  autoComplete="current-password"
                  name="password"
                  type={visible ? "text" : "password"}
                  placeholder="Masukkan kata sandi"
                />
                <button
                  type="button"
                  aria-label={
                    visible ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"
                  }
                  aria-pressed={visible}
                  onClick={() => setVisible(!visible)}
                >
                  <Icon name="eye" />
                </button>
              </span>
            </label>
            <button className="button" type="submit">
              Masuk
            </button>
            <p className="form-message" role="status">
              {message}
            </p>
          </form>
          <p>Katalog bisa dibuka tanpa akun.</p>
          <hr />
          <a href="#/katalog">Lihat katalog →</a>
          <details className="preview-links">
            <summary>Pratinjau desain internal · data contoh</summary>
            <p>
              Pratinjau tidak membuka sesi atau memberikan hak akses. Data hanya
              berasal dari Figma.
            </p>
            <a href="#/pratinjau/owner">Dashboard Owner</a>
            <a href="#/pratinjau/karyawan">Dashboard Pegawai toko</a>
            <a href="#/pratinjau/staff">Dashboard Staf persediaan</a>
          </details>
        </section>
      </main>
    </>
  );
}
