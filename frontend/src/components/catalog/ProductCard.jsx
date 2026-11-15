import AssetImage from '../common/AssetImage.jsx';
import { money, stockLabel, stores } from '../../data/designExamples.js';

export default function ProductCard({ product, store = '', framed = false }) {
  const location = stores.find((s) => s.id === (store || product.featuredStore));
  return <article className={`product-card ${framed ? 'product-card-framed' : ''}`}>
    <a href={`#/produk/${product.id}`} className="product-photo" aria-label={`Lihat ${product.name}`}>
      <AssetImage src={product.image} alt={product.name} width="250" height="240" />
    </a>
    <h3><a href={`#/produk/${product.id}`}>{product.name}</a></h3>
    <p className="product-subtitle">{product.subtitle}</p>
    <p className="price">{money(product.price)}</p>
    <p className="product-stock">{location.name} · {stockLabel(product.stock[location.id])}</p>
    <a className="product-link" href={`#/produk/${product.id}`}>Lihat produk <span aria-hidden="true">→</span></a>
  </article>;
}
