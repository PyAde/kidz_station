import { useState } from "react";
import PublicNavbar from "../../components/navigation/PublicNavbar.jsx";
import AssetImage from "../../components/common/AssetImage.jsx";
import Icon from "../../components/common/Icons.jsx";
import illustration from "../../assets/images/hero/komik-login-terbaru.png";

// Pemetaan akun simulasi lokal -> rute dashboard sesuai peran.
// Saat backend login siap, verifikasi dan peran diambil dari respons API.
const ROLE_ROUTES = {
  "adelio.pusat": "#/pratinjau/owner",
  "owner.demo": "#/pratinjau/owner",
  "gun.denpasar": "#/pratinjau/karyawan",
  "rani.denpasar": "#/pratinjau/karyawan",
  "bayu.denpasar": "#/pratinjau/staff",
};

export default function LoginPage() {
  const [namaLogin, setNamaLogin] = useState("");
  const [password, setPassword] = useState("");
  const [visible, setVisible] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  function handleSubmit(e) {
    e.preventDefault();
    setErrorMsg("");

    const key = namaLogin.trim().toLowerCase();
    const target = ROLE_ROUTES[key];

    if (!target || !password.trim()) {
      setErrorMsg("Nama pengguna atau kata sandi tidak sesuai.");
      return;
    }

    window.location.hash = target;
  }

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
          <h1>Masuk portal internal</h1>
          <p>Akses kasir, persediaan, dan laporan toko.</p>

          <form onSubmit={handleSubmit}>
            <label>
              Nama pengguna
              <input
                required
                autoComplete="username"
                name="nama_login"
                value={namaLogin}
                placeholder="Contoh: Gun.denpasar"
                onChange={(e) => {
                  setNamaLogin(e.target.value);
                  setErrorMsg("");
                }}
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
                  value={password}
                  placeholder="Masukkan kata sandi"
                  onChange={(e) => {
                    setPassword(e.target.value);
                    setErrorMsg("");
                  }}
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
          </form>

          <hr />
          <a href="#/">Kembali ke beranda →</a>
          <hr />
        </section>
      </main>
    </>
  );
}
