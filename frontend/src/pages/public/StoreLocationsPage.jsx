import PublicLayout from "../../layouts/PublicLayout.jsx";
import BaliMap from "../../components/visuals/BaliMap.jsx";
import "../../styles/interactive-home.css";

export default function StoreLocationsPage({ params }) {
  return (
    <PublicLayout>
      <div className="interactive-home standalone-locations">
        <section className="stores">
          <div className="wrap">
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
              Lokasi masih berupa area contoh dari desain. Alamat cabang dan jam
              operasional belum dikonfirmasi.
            </p>
          </div>
        </section>
      </div>
    </PublicLayout>
  );
}
