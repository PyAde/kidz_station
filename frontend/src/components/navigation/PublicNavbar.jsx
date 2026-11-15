import { useState } from 'react';
import logo from '../../assets/branding/logo-kidz-station-putih.svg';
import Icon from '../common/Icons.jsx';

export default function PublicNavbar({ compact = false, auth = false }) {
  const [query, setQuery] = useState('');
  function search(event) {
    event.preventDefault();
    window.location.hash = `/katalog?q=${encodeURIComponent(query)}`;
  }
  return <header className={`public-header ${compact ? 'compact-header' : 'catalog-header'} ${auth ? 'auth-header' : ''}`}>
    <div className="nav-main content-width">
      <a className="brand" href="#/" aria-label="Kidz Station, beranda"><img src={logo} alt="Kidz Station" width="221" height="30" /></a>
      {auth ? <nav aria-label="Navigasi utama" className="compact-nav"><a href="#/katalog">Jelajahi mainan</a><a href="#/lokasi">Lokasi toko</a></nav> : compact ? <nav aria-label="Navigasi utama" className="compact-nav">
        <a className="nav-search" href="#/katalog?cari=1"><span className="desktop-label">Cari mainan</span><span className="mobile-label">Cari</span></a>
        <a href="#/katalog">Katalog</a><a href="#/lokasi"><span className="desktop-label">Lokasi toko</span><span className="mobile-label">Lokasi</span></a>
      </nav> : <>
        <form className="nav-search-form" role="search" onSubmit={search}>
          <Icon name="search" /><label className="sr-only" htmlFor="nav-query">Cari mainan, merek, atau SKU</label>
          <input id="nav-query" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Cari mainan, merek, atau SKU" />
          <button className="sr-only" type="submit">Cari</button>
        </form><a className="catalog-nav-link" href="#/katalog">Katalog</a>
      </>}
    </div>
    {!compact && <>
      <nav className="category-nav" aria-label="Kategori mainan"><div className="content-width">
        {['Semua Mainan', 'Model kit', 'Konstruksi', 'Action Figure', 'Boneka', 'Kendaraan', 'Permainan Edukatif', 'Merek Populer'].map((name, i) => <a key={name} href={i === 0 || i === 7 ? '#/katalog' : `#/katalog?kategori=${encodeURIComponent(name)}`}>{name}</a>)}
      </div></nav>
      <div className="stock-strip"><div className="content-width"><span><Icon name="pin" size={20} /><span className="desktop-label">Stok tersedia berbeda di setiap toko</span><span className="mobile-label">Stok berbeda tiap toko</span></span><a href="#/lokasi">Lokasi toko</a></div></div>
    </>}
  </header>;
}
