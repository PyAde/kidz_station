// Data tampilan dari frame Figma. Bukan hasil API, database, atau lokasi resmi.
import rx78 from '../assets/images/hero/rx78.png';
import car from '../assets/extras/images/mobil-terpisah.png';
import lego from '../assets/images/products/originals/lego.jpg';
import pooh from '../assets/images/products/originals/pooh.jpg';
import nerf from '../assets/images/products/originals/nerf.jpg';
import aerial from '../assets/images/products/originals/gundam-aerial.jpg';

export const stores = [
  { id: 'denpasar', name: 'Denpasar', address: 'Denpasar, Bali', example: true },
  { id: 'kuta', name: 'Kuta', address: 'Kuta, Bali', example: true },
];

export const products = [
  { id: 'gundam-rx78', name: 'Gundam RX-78-2', brand: 'BANDAI', category: 'Model kit', subtitle: '1/144 Model Kit', price: 200000, minAge: 14, image: rx78, description: 'Model kit untuk dirakit dan dipajang.', stock: { denpasar: 9, kuta: 3 }, featuredStore: 'denpasar', node: '143:2632' },
  { id: 'lego-classic', name: 'LEGO Classic', brand: 'LEGO', category: 'Konstruksi', subtitle: 'Large Creative Brick Box', price: 350000, minAge: 4, image: lego, description: 'Set balok warna-warni untuk membuat beragam bentuk.', stock: { denpasar: null, kuta: 5 }, featuredStore: 'kuta', node: '247:3983' },
  { id: 'winnie-the-pooh', name: 'Winnie the Pooh', brand: 'SQUISHMALLOWS', category: 'Boneka', subtitle: 'Boneka koleksi', price: 150000, minAge: 3, image: pooh, description: 'Boneka koleksi karakter Winnie the Pooh.', stock: { denpasar: 2, kuta: null }, featuredStore: 'denpasar', node: '247:4233' },
  { id: 'nissan-skyline', name: 'Nissan Skyline GT-R', brand: 'KENDARAAN', category: 'Kendaraan', subtitle: 'Miniatur JDM', price: 45000, minAge: null, image: car, description: 'Miniatur Nissan Skyline GT-R untuk koleksi kendaraan.', stock: { denpasar: 10, kuta: null }, featuredStore: 'denpasar', node: '247:4483' },
  { id: 'nerf-spirit', name: 'NERF Spirit Blades', brand: 'NERF', category: 'Mainan aksi', subtitle: 'Mainan aksi', price: 150000, minAge: 8, image: nerf, description: 'Mainan aksi NERF Spirit Blades.', stock: { denpasar: 2, kuta: null }, featuredStore: 'denpasar', node: '247:4733' },
  { id: 'gundam-aerial', name: 'HG Gundam Aerial', brand: 'BANDAI', category: 'Model kit', subtitle: 'Model kit', price: 250000, minAge: 14, image: aerial, description: 'Model kit Gundam Aerial untuk dirakit dan dipajang.', stock: { denpasar: null, kuta: 3 }, featuredStore: 'kuta', node: '247:4981' },
];

export const money = (value) => `Rp${new Intl.NumberFormat('id-ID').format(value)}`;
export const stockLabel = (value) => value == null ? 'Belum ada data' : value === 0 ? 'Stok habis' : `${value} tersedia`;

export function filterProducts({ query = '', store = '', category = '', age = '', sort = '' } = {}) {
  const search = query.trim().toLocaleLowerCase('id-ID');
  const filtered = products.filter((p) =>
    `${p.name} ${p.brand} ${p.subtitle}`.toLocaleLowerCase('id-ID').includes(search) &&
    (!store || p.stock[store] != null) &&
    (!category || p.category === category) &&
    (age === '' || (p.minAge != null && Number(age) >= p.minAge)),
  );
  return sort === 'price' ? filtered.toSorted((a, b) => a.price - b.price) : sort === 'name' ? filtered.toSorted((a, b) => a.name.localeCompare(b.name, 'id')) : filtered;
}
