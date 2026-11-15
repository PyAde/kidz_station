import libraryURL from '../../assets/interactive/maplibre-gl.js?url';

// Memakai bundle 5.6.1 persis dari ZIP, bukan mengunduh library saat runtime.
// Promise bersama mencegah injeksi script ganda saat React StrictMode.
let pending;
export function loadMapLibre() {
  if (globalThis.maplibregl) return Promise.resolve(globalThis.maplibregl);
  if (!pending) pending = new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = libraryURL;
    script.async = true;
    script.onload = () => {
      if (globalThis.maplibregl) resolve(globalThis.maplibregl);
      else { script.remove(); pending = null; reject(new Error('Library peta tidak tersedia')); }
    };
    script.onerror = () => { script.remove(); pending = null; reject(new Error('Library peta gagal dimuat')); };
    document.head.append(script);
  });
  return pending;
}
