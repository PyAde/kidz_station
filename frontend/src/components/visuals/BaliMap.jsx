import { useCallback, useEffect, useRef, useState } from 'react';
import mapPreview from '../../assets/images/maps/bali-terbaru.png';
import mobilePreview from '../../assets/images/maps/bali-mobile-terbaru.png';
import pin from '../../assets/interactive/map-pin.svg';
import { loadMapLibre } from '../../visuals/bali/loadMapLibre.js';
import { BALI_BOUNDS, STORE_AREAS, REGIONS, STYLE_URL, TERRAIN_URL, googleMapsURL } from '../../visuals/bali/config.js';
import '../../assets/interactive/maplibre-gl.css';

export default function BaliMap({ initialStore = 'denpasar' }) {
  const [selected, setSelected] = useState(STORE_AREAS[initialStore] ? initialStore : 'denpasar');
  const [terrain, setTerrain] = useState(true);
  const [mapState, setMapState] = useState('loading');
  const [message, setMessage] = useState('Memuat peta Bali…');
  const container = useRef(null), card = useRef(null), map = useRef(null);
  const selectedRef = useRef(selected), terrainRef = useRef(terrain), ready = useRef(false), markers = useRef([]);
  const reduced = useRef(matchMedia('(prefers-reduced-motion: reduce)').matches);
  const area = STORE_AREAS[selected];

  const selectStore = useCallback((id) => {
    if (!STORE_AREAS[id]) return;
    setSelected(id); selectedRef.current = id;
    markers.current.forEach((marker) => marker.element.setAttribute('aria-pressed', String(marker.id === id)));
    if (ready.current) map.current.flyTo({ center: STORE_AREAS[id].point, zoom: 13.8, pitch: terrainRef.current ? 48 : 0, bearing: terrainRef.current ? -12 : 0, duration: reduced.current ? 0 : 1600, essential: false });
  }, []);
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
    const handleError = () => unavailable('Sebagian data peta belum termuat. Detail area dan tautan Google Maps tetap dapat digunakan.');
    function onLoad() {
      if (disposed) return;
      try {
        // TileJSON tidak menetapkan maxzoom; tile Bali z13 mengembalikan 404.
        // Gunakan DEM z0–12 dan biarkan MapLibre memperbesar relief untuk zoom jalan.
        instance.addSource('bali-terrain', { type: 'raster-dem', url: TERRAIN_URL, encoding: 'terrarium', tileSize: 512, maxzoom: 12, attribution: '© Mapterhorn' });
        if (terrainRef.current) instance.setTerrain({ source: 'bali-terrain', exaggeration: 1.35 });
        instance.addSource('bali-regions', { type: 'geojson', data: { type: 'FeatureCollection', features: REGIONS.map(([name, x, y]) => ({ type: 'Feature', properties: { name: 'KAB. ' + name }, geometry: { type: 'Point', coordinates: [x, y] } })) } });
        instance.addLayer({ id: 'bali-regions-label', type: 'symbol', source: 'bali-regions', minzoom: 7, maxzoom: 11, layout: { 'text-field': ['get', 'name'], 'text-font': ['Noto Sans Regular'], 'text-size': ['interpolate', ['linear'], ['zoom'], 7, 10, 10, 12], 'text-letter-spacing': .07, 'text-allow-overlap': false }, paint: { 'text-color': '#385574', 'text-halo-color': '#ffffff', 'text-halo-width': 1.6 } });
        const library = globalThis.maplibregl;
        for (const [id, store] of Object.entries(STORE_AREAS)) {
          const element = document.createElement('button');
          element.type = 'button'; element.className = 'map-marker';
          element.setAttribute('aria-label', 'Lihat detail area contoh ' + store.area);
          element.setAttribute('aria-pressed', String(id === selectedRef.current));
          const icon = document.createElement('img'); icon.src = pin; icon.alt = '';
          element.append(icon, document.createTextNode(id === 'denpasar' ? 'Denpasar' : 'Kuta'));
          const click = () => selectStore(id);
          element.addEventListener('click', click);
          const marker = new library.Marker({ element, anchor: 'bottom' }).setLngLat(store.point).addTo(instance);
          markers.current.push({ id, element, marker, click });
        }
        ready.current = true; clearTimeout(timer); setMessage(''); setMapState('ready');
        instance.resize(); overview();
        resizeObserver = new ResizeObserver(() => { if (!disposed) instance.resize(); });
        resizeObserver.observe(container.current);
      } catch { unavailable('Peta belum dapat ditampilkan lengkap. Informasi area dan Google Maps tetap tersedia.'); }
    }
    async function start() {
      if (disposed || starting) return;
      starting = true;
      try {
        const probe = document.createElement('canvas');
        const context = probe.getContext('webgl2') || probe.getContext('webgl');
        if (!context) { unavailable('WebGL tidak tersedia. Ditampilkan pratinjau peta statis; pilih area untuk melihat informasinya.'); return; }
        context.getExtension('WEBGL_lose_context')?.loseContext();
        const library = await loadMapLibre();
        if (disposed) return;
        instance = new library.Map({ container: container.current, style: STYLE_URL, bounds: BALI_BOUNDS, fitBoundsOptions: { padding: 35 }, pitch: 46, bearing: -12, maxPitch: 65, maxZoom: 18, minZoom: 6, maxBounds: [[113.8, -9.5], [116.5, -7.5]], attributionControl: true, cooperativeGestures: true, fadeDuration: reduced.current ? 0 : 250 });
        map.current = instance;
        instance.addControl(new library.NavigationControl({ visualizePitch: true }), 'top-right');
        instance.addControl(new library.ScaleControl({ maxWidth: 100, unit: 'metric' }), 'bottom-left');
        instance.on('load', onLoad); instance.on('error', handleError);
        timer = setTimeout(() => {
          if (!disposed && !ready.current) { setMapState('fallback'); setMessage('Peta masih memuat. Sambil menunggu, pilih area dan buka Google Maps.'); }
        }, 20000);
      } catch { unavailable('Peta interaktif belum tersedia di perangkat ini. Pilih area dan buka Google Maps.'); }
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
      for (const { element, click, marker } of markers.current) { element.removeEventListener('click', click); marker.remove(); }
      markers.current = []; ready.current = false;
      if (instance) { instance.off('load', onLoad); instance.off('error', handleError); instance.remove(); }
      map.current = null;
    };
  }, [overview, selectStore]);

  const fallback = mapState === 'fallback';
  return <div className="store-layout" data-map-state={mapState} data-map-mode={terrain ? '3d' : '2d'} data-figma-node="362:3086">
    <div className="map-card" ref={card}>
      <div className="map-toolbar"><div className="map-modes" role="group" aria-label="Tampilan peta"><button type="button" aria-pressed={terrain} disabled={fallback && !ready.current} onClick={() => changeMode(true)}>Peta 3D</button><button type="button" aria-pressed={!terrain} disabled={fallback && !ready.current} onClick={() => changeMode(false)}>Peta 2D</button></div><button className="reset-map" type="button" onClick={overview} disabled={!ready.current}>Seluruh Bali</button></div>
      <div className="map-viewport">
        {fallback && <picture className="map-static-fallback"><source media="(max-width: 767px)" srcSet={mobilePreview} /><img src={mapPreview} alt="Pratinjau statis Bali dengan dua area contoh Denpasar dan Kuta" /></picture>}
        <div ref={container} className="bali-map-canvas" role="region" aria-label="Peta geografis interaktif Bali dengan jalan dan nama wilayah" aria-busy={mapState === 'loading'} />
      </div>
      {message && <div className="map-status" role="status">{message}</div>}
      <div className="map-foot"><span>Perbesar untuk melihat jalan &amp; nama wilayah.</span><span>Geser untuk menjelajah</span></div>
      <p className="map-credits">© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a> · <a href="https://openfreemap.org/" target="_blank" rel="noreferrer">OpenFreeMap</a> · <a href="https://mapterhorn.com/attribution/" target="_blank" rel="noreferrer">Mapterhorn</a>{fallback ? ' · Pratinjau statis' : ''}</p>
    </div>
    <aside className="store-panel" aria-label="Pilihan dan detail toko"><div className="panel-heading"><h3>Tujuan kunjunganmu</h3><span>2 area contoh</span></div>
      <div className="store-options">{Object.entries(STORE_AREAS).map(([id, store]) => <button type="button" key={id} aria-pressed={selected === id} onClick={() => selectStore(id)}><img src={pin} alt="" /><span><b>{id === 'denpasar' ? 'Denpasar' : 'Kuta'}</b><small>{id === 'denpasar' ? 'Kota Denpasar, Bali' : 'Kabupaten Badung, Bali'}</small></span><span aria-hidden="true">↗</span></button>)}</div>
      <div className="store-detail" aria-live="polite"><span className="sample-label">LOKASI CONTOH</span><h3>{area.name}</h3><dl><dt>Area / alamat</dt><dd><a href={googleMapsURL(area)} target="_blank" rel="noopener noreferrer">{area.area} <span aria-hidden="true">↗</span></a><small>Alamat lengkap belum dikonfirmasi.</small></dd><dt>Jam operasional</dt><dd>Belum dikonfirmasi</dd><dt>Layanan</dt><dd>Pembelian &amp; pembayaran di kasir toko.</dd></dl>
        <a className="button maps-link" href={googleMapsURL(area)} target="_blank" rel="noopener noreferrer">Cari toko di Google Maps <span aria-hidden="true">↗</span></a><p className="detail-note">Pin menandai area contoh. Google Maps akan menampilkan hasil pencarian toko.</p>
      </div>
    </aside>
  </div>;
}
