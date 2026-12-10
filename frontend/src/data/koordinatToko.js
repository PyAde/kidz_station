// Koordinat toko untuk penanda di peta Bali (#/lokasi dan beranda) dan untuk
// tautan Google Maps di panel "Tujuan kunjunganmu". Database dan API belum
// mempunyai kolom koordinat; data ini hanya di frontend.
//
// Pencocokan memakai nama_lokasi dari API, harus sama persis (termasuk huruf
// besar/kecil dan spasi), bukan kode_lokasi. Kode pernah dipakai untuk toko
// berbeda (TK01 dulu "Kidz Station Singaraja" di data dummy, sekarang
// "Kidz Station Level 21 Mall"), jadi nama lebih aman sebagai kunci.
// Jika nama toko di database diganti, ganti juga nama di daftar ini.
//
// Isi lat/lng dengan angka desimal, misalnya dari Google Maps: klik kanan
// titik toko, lalu klik angka koordinat untuk menyalinnya.
// Toko yang namanya tidak ada di sini tetap tampil di daftar tetapi tanpa
// penanda, tautan Google Maps mencari nama + alamat toko, dan tautan
// "Tampilan satelit" serta "Lihat depan toko" disembunyikan.
// Toko yang tidak dikembalikan API (tidak aktif atau gudang) tidak tampil
// walaupun ada di sini; penandanya muncul otomatis bila toko itu diaktifkan.
export const KOORDINAT_TOKO = [
  // Gerai Kidz Station asli (sumber: Google Maps, dicek 24 November 2026).
  { nama: 'Kidz Station Level 21 Mall', lat: -8.66987, lng: 115.2143 }, // Denpasar
  { nama: 'Kidz Station Mal Bali Galeria', lat: -8.72317, lng: 115.18392 }, // Kuta
  { nama: 'Kidz Station Sanur', lat: -8.68692, lng: 115.26354 }, // Sanur
  { nama: 'Kidz Station Beachwalk', lat: -8.7169, lng: 115.17023 }, // Kuta

  // Toko data dummy (database/kidz_station_data_dummy.sql) dengan alamat contoh.
  // Koordinat = perkiraan pusat kota, bukan alamat toko asli.
  { nama: 'Kidz Station Singaraja', lat: -8.112, lng: 115.0882 }, // TK05
  { nama: 'Kidz Station Tabanan', lat: -8.5397, lng: 115.125 }, // TK06
  { nama: 'Kidz Station Gianyar', lat: -8.544, lng: 115.3253 }, // TK07, aktif = 0
];

// Koordinat valid untuk satu toko (objek dari GET /api/publik/lokasi),
// atau null jika namanya belum terdaftar atau angkanya belum diisi.
export function koordinatToko(toko) {
  if (!toko) return null;
  const k = KOORDINAT_TOKO.find((entri) => entri.nama === toko.nama_lokasi);
  if (!k || !Number.isFinite(k.lat) || !Number.isFinite(k.lng)) return null;
  return k;
}

const MAPS = "https://www.google.com/maps";

// Tautan Google Maps URLs (tanpa API key) untuk toko yang dipilih.
// Satelit dan Street View hanya tersedia jika koordinat sudah diisi.
export function tautanPetaToko(toko) {
  const k = koordinatToko(toko);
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
