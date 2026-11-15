import { useState } from 'react';

export default function AssetImage({ src, alt, className = '', eager = false, ...props }) {
  const [failed, setFailed] = useState(false);
  return failed
    ? <div className={`asset-error ${className}`} role="img" aria-label={alt}>Gambar tidak dapat dimuat: {alt}</div>
    : <img {...props} src={src} alt={alt} className={className} loading={eager ? 'eager' : 'lazy'} decoding="async" onError={() => setFailed(true)} />;
}
