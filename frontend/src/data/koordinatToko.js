// Koordinat toko untuk penanda di peta Bali (#/lokasi dan beranda) dan untuk
// tautan Google Maps di panel "Tujuan kunjunganmu". Database dan API belum
// mempunyai kolom koordinat; data ini hanya di frontend.
//
// Kunci memakai kode_lokasi dari API (bukan id_lokasi, karena id bisa berubah
// saat data dimuat ulang). Isi lat/lng dengan angka desimal, misalnya dari
// Google Maps: klik kanan titik toko, lalu klik angka koordinat untuk menyalinnya.
// Selama nilainya null, toko tetap tampil di daftar tetapi tanpa penanda,
// tautan Google Maps mencari nama + alamat toko, dan tautan "Tampilan satelit"
// serta "Lihat depan toko" di halaman peta disembunyikan.
// Toko yang tidak dikembalikan API (tidak aktif) tidak tampil walaupun ada di sini.
//
// Koordinat gerai Kidz Station asli (sumber: Google Maps, dicek 24 November 2026)
export const KOORDINAT_TOKO = {
  TK01: { lat: -8.66987, lng: 115.2143 }, // Level 21 Mall, Denpasar
  TK02: { lat: -8.72317, lng: 115.18392 }, // Mal Bali Galeria, Kuta
  TK03: { lat: -8.68692, lng: 115.26354 }, // Sanur
  TK04: { lat: -8.7169, lng: 115.17023 }, // Beachwalk, Kuta
};

// Koordinat valid untuk satu toko, atau null jika belum diisi.
export function koordinatToko(kodeLokasi) {
  const k = KOORDINAT_TOKO[kodeLokasi];
  if (!k || !Number.isFinite(k.lat) || !Number.isFinite(k.lng)) return null;
  return k;
}

const MAPS = "https://www.google.com/maps";

// Tautan Google Maps URLs (tanpa API key) untuk toko yang dipilih.
// Satelit dan Street View hanya tersedia jika koordinat sudah diisi.
export function tautanPetaToko(toko) {
  const k = koordinatToko(toko.kode_lokasi);
  if (!k) {
    const cari = encodeURIComponent(`${toko.nama_lokasi}, ${toko.alamat_lokasi}`);
    return { peta: `${MAPS}/search/?api=1&query=${cari}`, satelit: null, depan: null };
  }
  const titik = encodeURIComponent(`${k.lat},${k.lng}`);
  return {
    peta: `${MAPS}/search/?api=1&query=${titik}`,
    satelit: `${MAPS}/@?api=1&map_action=map&center=${titik}&zoom=19&basemap=satellite`,
    depan: `${MAPS}/@?api=1&map_action=pano&viewpoint=${titik}`,
  };
}
