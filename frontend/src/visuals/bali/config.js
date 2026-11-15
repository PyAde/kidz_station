// Nilai persis stores.js Code Layer 362:3086. Titik ini area contoh, bukan cabang resmi.
export const STORE_AREAS = {
  denpasar: { name: 'Kidz Station Denpasar', area: 'Denpasar, Bali', point: [115.2167, -8.6705], query: 'Kidz Station Denpasar Bali' },
  kuta: { name: 'Kidz Station Kuta', area: 'Kuta, Kabupaten Badung, Bali', point: [115.172, -8.722], query: 'Kidz Station Kuta Bali' },
};
export const BALI_BOUNDS = [[114.43, -8.88], [115.74, -8.00]];
export const STYLE_URL = 'https://tiles.openfreemap.org/styles/liberty';
export const TERRAIN_URL = 'https://tiles.mapterhorn.com/tilejson.json';
export const REGIONS = [
  ['JEMBRANA', 114.67, -8.30], ['TABANAN', 115.06, -8.41], ['BULELENG', 114.98, -8.16],
  ['BADUNG', 115.19, -8.50], ['GIANYAR', 115.30, -8.48], ['BANGLI', 115.36, -8.30],
  ['KLUNGKUNG', 115.43, -8.55], ['KARANGASEM', 115.57, -8.37],
];
export const googleMapsURL = (area) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(area.query)}`;
