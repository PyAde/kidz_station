import { useEffect, useState } from 'react';
import { getHealth } from '../api/client';

export default function HomePage() {
  const [status, setStatus] = useState('Memeriksa koneksi backend...');
  useEffect(() => {
    let active = true;
    getHealth().then(() => { if (active) setStatus('Backend tersedia'); })
      .catch(() => { if (active) setStatus('Backend belum dapat dihubungi'); });
    return () => { active = false; };
  }, []);
  return <main><h1>Simulasi Kidz Station</h1><p>Kerangka awal aplikasi.</p><p>{status}</p></main>;
}
