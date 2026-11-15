// Salinan angka/teks dari frame dashboard Figma; tidak merepresentasikan izin akun.
export const dashboards = {
  owner: {
    role: 'Owner', scope: 'Semua lokasi', title: 'Ringkasan usaha', node: '272:2548',
    subtitle: '23–29 Oktober 2026 · Seluruh toko dan gudang',
    nav: ['Dashboard', 'Transaksi', 'Laporan penjualan', 'Persediaan', 'Produk', 'Akun & akses'],
    metrics: [['Penjualan bersih', 'Rp11.750.000', 'Hanya transaksi selesai'], ['Laba kotor', 'Rp3.525.000', 'Penjualan bersih dikurangi HPP'], ['Transaksi selesai', '47 nota', 'Seluruh toko']],
    actions: [['Transaksi', 'Lihat status dan detail nota lintas toko.', 'Buka transaksi'], ['Laporan', 'Bandingkan penjualan, laba, dan kelompok usia.', 'Buka laporan'], ['Persediaan', 'Pantau stok toko dan gudang.', 'Buka persediaan'], ['Akun', 'Kelola pengguna internal dan perannya.', 'Buka akun']],
    tableTitle: 'Contoh nota lintas toko', columns: ['Nomor nota', 'Toko', 'Status', 'Nilai nota', 'Petugas'],
    rows: [['TRX-DEMO-001', 'Denpasar', 'Selesai', 'Rp250.000', 'Rani'], ['TRX-DEMO-002', 'Denpasar', 'Draft', 'Rp350.000', 'Sari'], ['TRX-KTA-014', 'Kuta', 'Selesai', 'Rp450.000', 'Ayu']],
  },
  karyawan: {
    role: 'Pegawai toko', scope: 'Kidz Station Denpasar', title: 'Meja kasir Denpasar', node: '272:2549',
    subtitle: '30 Oktober 2026 · Hanya transaksi di toko penempatan', nav: ['Dashboard', 'Daftar nota', 'Buat nota', 'Pelanggan'],
    metrics: [['Nota belum dibayar', '3 draft', 'Bisa dilanjutkan di kasir'], ['Transaksi selesai', '12 nota', 'Sudah dibayar di toko'], ['Pembeli member', '8 pelanggan', 'Dari transaksi hari ini']],
    actions: [['Nota baru', 'Catat pembelian member atau nonmember.', 'Buka nota baru'], ['Daftar nota', 'Lanjutkan draft dan lihat nota selesai.', 'Buka daftar nota'], ['Pelanggan', 'Lihat data member yang dibutuhkan di kasir.', 'Buka pelanggan']],
    tableTitle: 'Nota hari ini', columns: ['Nomor nota', 'Pembeli', 'Status', 'Nilai nota', 'Pembuat'],
    rows: [['TRX-DEMO-002', 'Budi', 'Draft', 'Rp350.000', 'Sari'], ['TRX-DEMO-001', 'Budi', 'Selesai', 'Rp250.000', 'Rani'], ['TRX-DEMO-003', 'Nonmember', 'Draft', 'Rp150.000', 'Rani']],
  },
  staff: {
    role: 'Staf persediaan', scope: 'Kidz Station Denpasar', title: 'Persediaan Denpasar', node: '272:2550',
    subtitle: '30 Oktober 2026 · Rak dan stok di lokasi penempatan', nav: ['Dashboard', 'Persediaan', 'Perbarui stok', 'Pembaruan stok'],
    metrics: [['Stok siap jual', '23 unit', 'Akumulasi rak di lokasi ini'], ['Perlu ditinjau', '3 posisi rak', 'Stok rendah atau habis'], ['Produk tercatat', '5 mainan', 'Tersebar pada 6 posisi rak']],
    actions: [['Persediaan', 'Lihat stok total, disisihkan, dan siap jual.', 'Buka persediaan'], ['Pembaruan stok', 'Lihat waktu dan petugas yang terakhir mengubah stok.', 'Buka pembaruan stok']],
    tableTitle: 'Stok dan status rak', columns: ['Produk / rak', 'Total', 'Disisihkan', 'Siap jual', 'Terakhir diperbarui', 'Status'],
    rows: [['Gundam · A01', '10', '2', '8', 'Dewa · 14.32', 'Cukup'], ['Gundam · A02', '2', '1', '1', 'Dewa · 11.10', 'Rendah'], ['LEGO Classic · D01', '0', '0', '0', 'Dewa · 10.15', 'Habis'], ['NERF · E01', '3', '1', '2', 'Dewa · 09.40', 'Rendah']],
  },
};
