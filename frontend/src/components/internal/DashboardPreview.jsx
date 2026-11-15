import { useRef, useState } from 'react';
import InternalLayout from '../../layouts/InternalLayout.jsx';
import { dashboards } from '../../data/dashboardExamples.js';

function Status({ value }) {
  const tone = ['Selesai', 'Cukup'].includes(value) ? 'success' : value === 'Habis' ? 'danger' : 'warning';
  return <span className={`status status-${tone}`}>{value}</span>;
}

export default function DashboardPreview({ role }) {
  const design = dashboards[role];
  const dialog = useRef(null);
  const [action, setAction] = useState('');
  function showAction(name) { if (name === 'Dashboard') return; setAction(name); dialog.current.showModal(); }
  return <InternalLayout design={design} onAction={showAction}>
    <div className="workspace-accent" /><p className="eyebrow">DASHBOARD {design.role.toUpperCase()}</p><h1>{design.title}</h1><p className="muted">{design.subtitle}</p>
    <p className="preview-notice">Pratinjau desain Figma · Data contoh · Belum terhubung ke login atau API.</p>
    <div className="metric-grid">{design.metrics.map(([name, value, desc]) => <section className="metric" key={name}><p>{name}</p><h2>{value}</h2><p className="small">{desc}</p></section>)}</div>
    <h2 className="workspace-heading">Akses cepat</h2><div className="quick-actions" style={{ '--action-count': design.actions.length }}>{design.actions.map(([name, desc, label]) => <section key={name}><h3>{name}</h3><p>{desc}</p><button className="button button-outline" onClick={() => showAction(label)}>{label}</button></section>)}</div>
    {role === 'owner' && <button className="button button-outline report-action" onClick={() => showAction('Grafik penjualan dan lokasi')}>Grafik penjualan dan lokasi</button>}
    <h2 className="workspace-heading">{design.tableTitle}</h2>
    <div className="dashboard-table"><table><thead><tr>{design.columns.map((col) => <th key={col} scope="col">{col}</th>)}<th scope="col">Aksi</th></tr></thead><tbody>{design.rows.map((row, i) => <tr key={row[0]}>{row.map((value, j) => <td key={design.columns[j]}>{['Selesai', 'Draft', 'Cukup', 'Rendah', 'Habis'].includes(value) ? <Status value={value} /> : j === 0 ? <strong>{value}</strong> : value}</td>)}<td>{i < (role === 'karyawan' ? 2 : 1) ? <button className="button button-outline" onClick={() => showAction(row[0])}>{role === 'staff' ? 'Buka stok' : role === 'karyawan' && i === 0 ? 'Lanjutkan' : 'Lihat detail'}</button> : '—'}</td></tr>)}</tbody></table></div>
    <div className="dashboard-mobile-cards">{design.rows.map((row, i) => <article key={row[0]}><h3>{row[0]}</h3>{row.slice(1).map((value, j) => <p key={design.columns[j + 1]}>{['Selesai', 'Draft', 'Cukup', 'Rendah', 'Habis'].includes(value) ? <Status value={value} /> : `${design.columns[j + 1]}: ${value}`}</p>)}{i < (role === 'karyawan' ? 2 : 1) && <button className="button button-outline" onClick={() => showAction(row[0])}>{role === 'staff' ? 'Buka stok' : role === 'karyawan' && i === 0 ? 'Lanjutkan' : 'Lihat detail'}</button>}</article>)}</div>
    {role === 'staff' && <section className="staff-access"><h3>Akses staf persediaan</h3><p>Staf menangani stok dan rak di lokasi penempatan. Nota pelanggan, pembayaran, dan laba tersedia bagi peran yang berwenang.</p></section>}
    {role === 'owner' && <button className="button report-action" onClick={() => showAction('Daftar transaksi')}>Lihat daftar transaksi</button>}
    <a className="button button-outline mobile-logout" href="#/internal/login">Keluar</a><footer className="workspace-footer">Kidz Station · Operasional toko · Data simulasi</footer>
    <dialog className="preview-dialog" ref={dialog}><h2>{action}</h2><p>Bagian ini masih pratinjau desain. Operasi {role === 'staff' ? 'persediaan' : 'internal'} memerlukan API dan akun yang diverifikasi backend.</p><p>Tidak ada data yang diubah.</p><form method="dialog"><button className="button" autoFocus>Kembali ke dashboard</button></form></dialog>
  </InternalLayout>;
}
