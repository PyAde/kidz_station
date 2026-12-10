import { useCallback, useEffect, useRef, useState } from 'react';
import mapPreview from '../../assets/images/maps/bali-terbaru.png';
import mobilePreview from '../../assets/images/maps/bali-mobile-terbaru.png';
import pin from '../../assets/interactive/map-pin.svg';
import { loadMapLibre } from '../../visuals/bali/loadMapLibre.js';
import { BALI_BOUNDS, REGIONS, STYLE_URL, TERRAIN_URL } from '../../visuals/bali/config.js';
import { koordinatToko, tautanPetaToko } from '../../data/koordinatToko.js';
import { ambilDaftarToko } from '../../services/catalogService.js';
import '../../assets/interactive/maplibre-gl.css';

// Nama pendek untuk penanda peta: "Kidz Station Beachwalk" -> "Beachwalk".
const namaPendek = (nama) => nama.replace(/^Kidz Station\s+/i, '');
// Zoom saat berpusat ke satu toko: cukup dekat untuk melihat jalan di sekitar
// mal, tetapi toko tetangga (berjarak 2–7 km) masih dekat di luar layar.
const ZOOM_TOKO = 14;

// Penanda terpilih diberi aria-pressed=true (gaya menonjol di CSS) dan
// z-index lebih tinggi supaya tidak tertutup penanda lain yang berdekatan.
function tandaiPenanda(element, terpilih) {
  element.setAttribute('aria-pressed', String(terpilih));
  element.style.zIndex = terpilih ? '2' : '1';
}

// Daftar toko dari GET /api/publik/lokasi. initialStore berisi kode_lokasi
// (misalnya "TK01") dari #/lokasi?toko=TK01; toko itu dipilih dan peta
// berpusat ke sana jika namanya terdaftar di data/koordinatToko.js.
// kode_lokasi hanya dipakai sebagai penanda pilihan di UI; koordinat dicari
// dari objek toko (nama_lokasi), bukan dari kode.
export default function BaliMap({ initialStore = null }) {
  const kodeAwal = initialStore ? initialStore.toUpperCase() : null;
  const kodeAwalRef = useRef(kodeAwal);
  const [toko, setToko] = useState({ status: 'loading', daftar: [], error: '' });
  const [ulang, setUlang] = useState(0);
  const [selected, setSelected] = useState(kodeAwal);
  const [terrain, setTerrain] = useState(true);
  const [mapState, setMapState] = useState('loading');
  const [mapReady, setMapReady] = useState(false);
  const [message, setMessage] = useState('Memuat peta Bali…');
  const container = useRef(null), card = useRef(null), map = useRef(null);
  const selectedRef = useRef(null), terrainRef = useRef(terrain), ready = useRef(false), markers = useRef([]);
  const reduced = useRef(matchMedia('(prefers-reduced-motion: reduce)').matches);

  const daftar = toko.daftar;
  const aktif = daftar.find((t) => t.kode_lokasi === selected) ?? daftar[0] ?? null;
  const kodeAktif = aktif?.kode_lokasi ?? null;
  const kodeTidakAda = toko.status === 'ready' && kodeAwal && !daftar.some((t) => t.kode_lokasi === kodeAwal);

  useEffect(() => {
    const controller = new AbortController();
    setToko((lama) => ({ status: 'loading', daftar: lama.daftar, error: '' }));
    ambilDaftarToko({ signal: controller.signal })
      .then((hasil) => setToko({ status: 'ready', daftar: hasil, error: '' }))
      .catch((error) => {
        if (error.name === 'AbortError') return;
        setToko({ status: 'error', daftar: [], error: error.message });
      });
    return () => controller.abort();
  }, [ulang]);

  const terbangKe = useCallback((t) => {
    const k = koordinatToko(t);
    if (!k || !ready.current) return;
    map.current.flyTo({ center: [k.lng, k.lat], zoom: ZOOM_TOKO, pitch: terrainRef.current ? 48 : 0, bearing: terrainRef.current ? -12 : 0, duration: reduced.current ? 0 : 1600, essential: false });
  }, []);
  const selectStore = useCallback((t) => {
    const kode = t.kode_lokasi;
    setSelected(kode); selectedRef.current = kode;
    markers.current.forEach((marker) => tandaiPenanda(marker.element, marker.kode === kode));
    terbangKe(t);
  }, [terbangKe]);
  const overview = useCallback(() => {
    if (ready.current) map.current.fitBounds(BALI_BOUNDS, { padding: innerWidth < 560 ? 25 : 38, pitch: terrainRef.current ? 46 : 0, bearing: terrainRef.current ? -12 : 0, duration: reduced.current ? 0 : 1200 });
  }, []);
  function changeMode(value) {
    setTerrain(value); terrainRef.current = value;
    if (!ready.current) return;
    map.current.setTerrain(value ? { source: 'bali-terrain', exaggeration: 1.35 } : null);
    map.current.easeTo({ pitch: value ? 48 : 0, bearing: value ? -12 : 0, duration: reduced.current ? 0 : 700 });
  }

  useEffect(() => {
    let disposed = false, starting = false, timer, resizeObserver, observer, instance;
    const media = matchMedia('(prefers-reduced-motion: reduce)');
    const preference = (event) => { reduced.current = event.matches; };
    media.addEventListener('change', preference);
    function unavailable(text) {
      if (!disposed) { setMapState(ready.current ? 'partial' : 'fallback'); setMessage(text); }
    }
    const handleError = () => unavailable('Sebagian data peta belum termuat. Detail toko dan tautan Google Maps tetap dapat digunakan.');
    function onLoad() {
      if (disposed) return;
      try {
        // TileJSON tidak menetapkan maxzoom; tile Bali z13 mengembalikan 404.
        // Gunakan DEM z0–12 dan biarkan MapLibre memperbesar relief untuk zoom jalan.
        instance.addSource('bali-terrain', { type: 'raster-dem', url: TERRAIN_URL, encoding: 'terrarium', tileSize: 512, maxzoom: 12, attribution: '© Mapterhorn' });
        if (terrainRef.current) instance.setTerrain({ source: 'bali-terrain', exaggeration: 1.35 });
        instance.addSource('bali-regions', { type: 'geojson', data: { type: 'FeatureCollection', features: REGIONS.map(([name, x, y]) => ({ type: 'Feature', properties: { name: 'KAB. ' + name }, geometry: { type: 'Point', coordinates: [x, y] } })) } });
        instance.addLayer({ id: 'bali-regions-label', type: 'symbol', source: 'bali-regions', minzoom: 7, maxzoom: 11, layout: { 'text-field': ['get', 'name'], 'text-font': ['Noto Sans Regular'], 'text-size': ['interpolate', ['linear'], ['zoom'], 7, 10, 10, 12], 'text-letter-spacing': .07, 'text-allow-overlap': false }, paint: { 'text-color': '#385574', 'text-halo-color': '#ffffff', 'text-halo-width': 1.6 } });
        ready.current = true; clearTimeout(timer); setMessage(''); setMapState('ready'); setMapReady(true);
        instance.resize(); overview();
        resizeObserver = new ResizeObserver(() => { if (!disposed) instance.resize(); });
        resizeObserver.observe(container.current);
      } catch { unavailable('Peta belum dapat ditampilkan lengkap. Informasi toko dan Google Maps tetap tersedia.'); }
    }
    async function start() {
      if (disposed || starting) return;
      starting = true;
      try {
        const probe = document.createElement('canvas');
        const context = probe.getContext('webgl2') || probe.getContext('webgl');
        if (!context) { unavailable('WebGL tidak tersedia. Ditampilkan pratinjau peta statis; pilih toko untuk melihat informasinya.'); return; }
        context.getExtension('WEBGL_lose_context')?.loseContext();
        const library = await loadMapLibre();
        if (disposed) return;
        instance = new library.Map({ container: container.current, style: STYLE_URL, bounds: BALI_BOUNDS, fitBoundsOptions: { padding: 35 }, pitch: 46, bearing: -12, maxPitch: 65, maxZoom: 18, minZoom: 6, maxBounds: [[113.8, -9.5], [116.5, -7.5]], attributionControl: true, cooperativeGestures: true, fadeDuration: reduced.current ? 0 : 250 });
        map.current = instance;
        instance.addControl(new library.NavigationControl({ visualizePitch: true }), 'top-right');
        instance.addControl(new library.ScaleControl({ maxWidth: 100, unit: 'metric' }), 'bottom-left');
        instance.on('load', onLoad); instance.on('error', handleError);
        timer = setTimeout(() => {
          if (!disposed && !ready.current) { setMapState('fallback'); setMessage('Peta masih memuat. Sambil menunggu, pilih toko dan buka Google Maps.'); }
        }, 20000);
      } catch { unavailable('Peta interaktif belum tersedia di perangkat ini. Pilih toko dan buka Google Maps.'); }
    }
    if ('IntersectionObserver' in window) {
      observer = new IntersectionObserver((entries) => {
        if (entries.some((entry) => entry.isIntersecting)) { start(); observer.disconnect(); }
      }, { rootMargin: '300px' });
      observer.observe(card.current);
    } else start();
    return () => {
      disposed = true; clearTimeout(timer); observer?.disconnect(); resizeObserver?.disconnect();
      media.removeEventListener('change', preference);
      ready.current = false; setMapReady(false);
      if (instance) { instance.off('load', onLoad); instance.off('error', handleError); instance.remove(); }
      map.current = null;
    };
  }, [overview]);

  useEffect(() => { selectedRef.current = kodeAktif; }, [kodeAktif]);

  // Penanda hanya untuk toko yang koordinatnya sudah diisi. Posisinya lat/lng
  // asli; MapLibre memproyeksikannya ke layar (Web Mercator), jadi tidak ada
  // konversi piksel manual. Dibuat ulang saat peta siap atau daftar toko berubah.
  // Jika halaman dibuka dengan ?toko= yang punya koordinat, peta berpusat ke
  // toko itu; jika tidak, peta memperlihatkan semua penanda toko sekaligus.
  useEffect(() => {
    if (!mapReady) return;
    const library = globalThis.maplibregl, instance = map.current;
    const dibuat = [];
    for (const t of daftar) {
      const k = koordinatToko(t);
      if (!k) continue;
      const element = document.createElement('button');
      element.type = 'button'; element.className = 'map-marker';
      element.setAttribute('aria-label', 'Pilih ' + t.nama_lokasi);
      tandaiPenanda(element, t.kode_lokasi === selectedRef.current);
      const icon = document.createElement('img'); icon.src = pin; icon.alt = '';
      element.append(icon, document.createTextNode(namaPendek(t.nama_lokasi)));
      const click = () => selectStore(t);
      element.addEventListener('click', click);
      const marker = new library.Marker({ element, anchor: 'bottom' }).setLngLat([k.lng, k.lat]).addTo(instance);
      dibuat.push({ kode: t.kode_lokasi, element, marker, click });
    }
    markers.current = dibuat;
    const awal = kodeAwalRef.current;
    const tokoAwal = awal && awal === selectedRef.current ? daftar.find((t) => t.kode_lokasi === awal) : null;
    if (koordinatToko(tokoAwal)) terbangKe(tokoAwal);
    else if (dibuat.length > 0) {
      const batas = new library.LngLatBounds();
      for (const { marker } of dibuat) batas.extend(marker.getLngLat());
      instance.fitBounds(batas, { padding: innerWidth < 560 ? 60 : 110, maxZoom: ZOOM_TOKO, pitch: terrainRef.current ? 48 : 0, bearing: terrainRef.current ? -12 : 0, duration: reduced.current ? 0 : 1200 });
    }
    return () => {
      for (const { element, click, marker } of dibuat) { element.removeEventListener('click', click); marker.remove(); }
      markers.current = [];
    };
  }, [mapReady, daftar, selectStore, terbangKe]);

  const fallback = mapState === 'fallback';
  const peta = aktif ? tautanPetaToko(aktif) : null;
  const adaKoordinat = Boolean(koordinatToko(aktif));

  let panelToko;
  if (toko.status === 'loading' && daftar.length === 0)
    panelToko = <p className="store-panel-state" role="status">Memuat daftar toko…</p>;
  else if (toko.status === 'error')
    panelToko = <div className="store-panel-state" role="alert">
      <p>Daftar toko gagal dimuat. {toko.error}</p>
      <button type="button" className="button" onClick={() => setUlang((n) => n + 1)}>Coba lagi</button>
    </div>;
  else if (daftar.length === 0)
    panelToko = <p className="store-panel-state">Belum ada toko aktif.</p>;
  else
    panelToko = <>
      {kodeTidakAda && <p className="store-panel-state" role="status">Toko “{initialStore}” tidak ditemukan. Menampilkan {aktif.nama_lokasi}.</p>}
      <ul className="store-options">{daftar.map((t) => {
        const tautan = tautanPetaToko(t);
        return <li key={t.kode_lokasi} className="store-option-item">
          <button type="button" aria-pressed={t.kode_lokasi === kodeAktif} onClick={() => selectStore(t)}>
            <img src={pin} alt="" /><span><b>{t.nama_lokasi}</b><small>{t.alamat_lokasi}</small></span>
          </button>
          <a className="store-option-maps" href={tautan.peta} target="_blank" rel="noopener noreferrer" aria-label={`Buka ${t.nama_lokasi} di Google Maps (tab baru)`}><span aria-hidden="true">↗</span></a>
        </li>;
      })}</ul>
      <div className="store-detail" aria-live="polite"><span className="sample-label">TOKO DIPILIH</span><h3>{aktif.nama_lokasi}</h3>
        <dl><dt>Alamat</dt><dd>{aktif.alamat_lokasi}</dd>
          <dt>Telepon</dt><dd>{aktif.no_telepon ? <a href={`tel:${aktif.no_telepon.replace(/[^\d+]/g, '')}`}>{aktif.no_telepon}</a> : 'Belum tersedia'}</dd>
          <dt>Layanan</dt><dd>Pembelian &amp; pembayaran di kasir toko.</dd></dl>
        <a className="button maps-link" href={peta.peta} target="_blank" rel="noopener noreferrer">Buka di Google Maps <span aria-hidden="true">↗</span><span className="sr-only"> (tab baru)</span></a>
        {(peta.satelit || peta.depan) && <p className="maps-extra">
          {peta.satelit && <a href={peta.satelit} target="_blank" rel="noopener noreferrer">Tampilan satelit <span aria-hidden="true">↗</span><span className="sr-only"> (tab baru)</span></a>}
          {peta.depan && <a href={peta.depan} target="_blank" rel="noopener noreferrer">Lihat depan toko <span aria-hidden="true">↗</span><span className="sr-only"> (tab baru)</span></a>}
        </p>}
        <p className="detail-note">{adaKoordinat ? 'Pin di peta menandai lokasi toko.' : 'Titik toko di peta belum tersedia. Google Maps mencari berdasarkan nama dan alamat toko.'}</p>
      </div>
    </>;

  return <div className="store-layout" data-map-state={mapState} data-map-mode={terrain ? '3d' : '2d'} data-figma-node="362:3086">
    <div className="map-card" ref={card}>
      <div className="map-toolbar"><div className="map-modes" role="group" aria-label="Tampilan peta"><button type="button" aria-pressed={terrain} disabled={fallback && !ready.current} onClick={() => changeMode(true)}>Peta 3D</button><button type="button" aria-pressed={!terrain} disabled={fallback && !ready.current} onClick={() => changeMode(false)}>Peta 2D</button></div><button className="reset-map" type="button" onClick={overview} disabled={!ready.current}>Seluruh Bali</button></div>
      <div className="map-viewport">
        {fallback && <picture className="map-static-fallback"><source media="(max-width: 767px)" srcSet={mobilePreview} /><img src={mapPreview} alt="Pratinjau statis peta Bali" /></picture>}
        <div ref={container} className="bali-map-canvas" role="region" aria-label="Peta geografis interaktif Bali dengan jalan dan nama wilayah" aria-busy={mapState === 'loading'} />
      </div>
      {message && <div className="map-status" role="status">{message}</div>}
      <div className="map-foot"><span>Perbesar untuk melihat jalan &amp; nama wilayah.</span><span>Geser untuk menjelajah</span></div>
      <p className="map-credits">© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a> · <a href="https://openfreemap.org/" target="_blank" rel="noreferrer">OpenFreeMap</a> · <a href="https://mapterhorn.com/attribution/" target="_blank" rel="noreferrer">Mapterhorn</a>{fallback ? ' · Pratinjau statis' : ''}</p>
    </div>
    <aside className="store-panel" aria-label="Pilihan dan detail toko"><div className="panel-heading"><h3>Tujuan kunjunganmu</h3>{toko.status === 'ready' && <span>{daftar.length} toko aktif</span>}</div>
      {panelToko}
    </aside>
  </div>;
}
