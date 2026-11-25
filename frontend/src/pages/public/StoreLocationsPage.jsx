import PublicLayout from "../../layouts/PublicLayout.jsx";
import BaliMap from "../../components/visuals/BaliMap.jsx";
import "../../styles/interactive-home.css";

// #/lokasi?toko=<kode_lokasi>&dari=<id_produk>
// toko: toko yang dipilih saat halaman dibuka; dari: produk asal untuk tautan kembali.
export default function StoreLocationsPage({ params }) {
  const dari = params.get("dari");
  const produkAsal = dari && /^[1-9]\d*$/.test(dari) ? dari : null;
  return (
    <PublicLayout>
      <div className="interactive-home standalone-locations">
        <section className="stores">
          <div className="wrap">
            {produkAsal && (
              <a className="back-to-product" href={`#/produk/${produkAsal}`}>
                ← Kembali ke produk
              </a>
            )}
            <div className="section-heading">
              <div>
                <div className="eyebrow">KUNJUNGI KIDZ STATION</div>
                <h1>Temukan toko di Bali</h1>
                <p>
                  Jelajahi pulau, pilih lokasi, lalu rencanakan kunjunganmu.
                </p>
              </div>
              <span className="map-badge">BALI, INDONESIA</span>
            </div>
            <BaliMap initialStore={params.get("toko")} />
            <p className="location-example-note">
              Daftar toko diambil dari data toko aktif. Pin hanya muncul untuk
              toko yang titik lokasinya sudah diisi; jam operasional belum
              tersedia.
            </p>
          </div>
        </section>
      </div>
    </PublicLayout>
  );
}
