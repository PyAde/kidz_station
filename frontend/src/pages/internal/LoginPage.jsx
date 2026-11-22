import { useState } from "react";
import PublicNavbar from "../../components/navigation/PublicNavbar.jsx";
import AssetImage from "../../components/common/AssetImage.jsx";
import Icon from "../../components/common/Icons.jsx";
import illustration from "../../assets/images/hero/komik-login-terbaru.png";

export default function LoginPage() {
  const [visible, setVisible] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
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
          <p className="eyebrow">AKSES INTERNAL</p>
          <h1>Masuk sebagai Owner</h1>
          <p>Semua lokasi toko dan gudang.</p>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              setErrorMsg("");
              setMessage(
                "Layanan login belum terhubung. Kredensial tidak dikirim atau disimpan.",
              );
            }}
          >
            <label>
              Nama pengguna
              <input
                required
                autoComplete="username"
                name="nama_login"
                defaultValue="owner.demo"
                placeholder="Contoh: owner.demo"
                onChange={() => setErrorMsg("")}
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
                  onChange={() => setErrorMsg("")}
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

            {errorMsg && (
              <div className="login-error-box" role="alert">
                {errorMsg}
              </div>
            )}

            <button className="button" type="submit">
              {errorMsg ? "Coba lagi" : "Masuk ke dashboard"}
            </button>

            {message && (
              <p className="form-message" role="status">
                {message}
              </p>
            )}
          </form>

          <button
            type="button"
            className="login-demo-trigger"
            onClick={() => {
              setMessage("");
              setErrorMsg("Nama pengguna atau kata sandi tidak sesuai.");
            }}
          >
            Coba kondisi gagal masuk
          </button>

          <hr />
          <a href="#/">Kembali ke beranda →</a>
          <details className="preview-links" open>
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
