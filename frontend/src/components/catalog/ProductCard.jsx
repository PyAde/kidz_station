import ProductImage from './ProductImage.jsx';
import { formatRupiah, labelStok, labelUsia } from './catalogFormat.js';

// product mengikuti bentuk ProdukKatalogOut dari GET /api/publik/produk.
export default function ProductCard({ product, framed = false }) {
  const href = `#/produk/${product.id_produk}`;
  return <article className={`product-card ${framed ? 'product-card-framed' : ''}`}>
    <a href={href} className="product-photo" aria-label={`Lihat ${product.nama_produk}`}>
      <ProductImage product={product} />
    </a>
    <h3><a href={href}>{product.nama_produk}</a></h3>
    <p className="product-subtitle">{product.merek} · {product.nama_kategori}</p>
    <p className="price">{formatRupiah(product.harga_jual)}</p>
    <p className="product-age">Usia {labelUsia(product.rentang_usia)}</p>
    <p className={`product-stock ${product.stok_tersedia > 0 ? '' : 'stock-empty'}`}>{labelStok(product.stok_tersedia)}</p>
    <a className="product-link" href={href}>Lihat produk <span aria-hidden="true">→</span></a>
  </article>;
}
