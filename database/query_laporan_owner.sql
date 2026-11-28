USE kidz_station;

-- Contoh parameter: semua toko, periode November 2026, lima produk, agregasi harian.
-- Gunakan NULL untuk membiarkan batas tanggal atau lokasi terbuka.
SET @dari = '2026-11-01', @sampai = '2026-11-30',
    @id_lokasi = NULL, @batas = 5, @per = 'hari';

-- laporan: produk-terlaris
-- Produk apa yang paling banyak terjual? Contoh: @batas = 5, @id_lokasi = 1.
-- ROW_NUMBER membatasi hasil ketika skrip dijalankan langsung di MariaDB.
WITH per_produk AS (
    SELECT pr.id_produk, pr.sku, pr.nama_produk,
           SUM(d.jumlah) AS jumlah_terjual,
           SUM(d.jumlah * d.harga_satuan) AS penjualan_kotor
    FROM transaksi AS t
    JOIN detail_transaksi AS d ON d.id_transaksi = t.id_transaksi
    JOIN persediaan AS p ON p.id_persediaan = d.id_persediaan
    JOIN produk AS pr ON pr.id_produk = p.id_produk
    WHERE t.status_transaksi = 'selesai' AND t.deleted_at IS NULL
      AND (@dari IS NULL OR t.tanggal_pembayaran >= @dari)
      AND (@sampai IS NULL OR @sampai = '9999-12-31'
           OR t.tanggal_pembayaran < DATE_ADD(@sampai, INTERVAL 1 DAY))
      AND (@id_lokasi IS NULL OR t.id_lokasi = @id_lokasi)
    GROUP BY pr.id_produk, pr.sku, pr.nama_produk
), peringkat AS (
    SELECT per_produk.*,
           ROW_NUMBER() OVER (ORDER BY jumlah_terjual DESC, sku, id_produk) AS urutan
    FROM per_produk
)
SELECT id_produk, sku, nama_produk, jumlah_terjual, penjualan_kotor
FROM peringkat
WHERE urutan <= @batas
ORDER BY urutan;

-- laporan: penjualan
-- Berapa transaksi dan penjualan bersih tiap periode? Contoh: @per = 'bulan'.
SELECT DATE_FORMAT(t.tanggal_pembayaran,
                   CASE WHEN @per = 'bulan' THEN '%Y-%m' ELSE '%Y-%m-%d' END) AS periode,
       COUNT(DISTINCT t.id_transaksi) AS jumlah_transaksi,
       SUM(t.jumlah_pembayaran) AS penjualan_bersih
FROM transaksi AS t
WHERE t.status_transaksi = 'selesai' AND t.deleted_at IS NULL
  AND (@dari IS NULL OR t.tanggal_pembayaran >= @dari)
  AND (@sampai IS NULL OR @sampai = '9999-12-31'
       OR t.tanggal_pembayaran < DATE_ADD(@sampai, INTERVAL 1 DAY))
  AND (@id_lokasi IS NULL OR t.id_lokasi = @id_lokasi)
GROUP BY periode
ORDER BY periode;

-- laporan: kategori
-- Kategori apa yang menyumbang penjualan kotor terbesar? Contoh: @dari = '2026-11-01'.
SELECT pr.nama_kategori, SUM(d.jumlah) AS jumlah_terjual,
       SUM(d.jumlah * d.harga_satuan) AS penjualan_kotor
FROM transaksi AS t
JOIN detail_transaksi AS d ON d.id_transaksi = t.id_transaksi
JOIN persediaan AS p ON p.id_persediaan = d.id_persediaan
JOIN produk AS pr ON pr.id_produk = p.id_produk
WHERE t.status_transaksi = 'selesai' AND t.deleted_at IS NULL
  AND (@dari IS NULL OR t.tanggal_pembayaran >= @dari)
  AND (@sampai IS NULL OR @sampai = '9999-12-31'
       OR t.tanggal_pembayaran < DATE_ADD(@sampai, INTERVAL 1 DAY))
  AND (@id_lokasi IS NULL OR t.id_lokasi = @id_lokasi)
GROUP BY pr.nama_kategori
ORDER BY penjualan_kotor DESC, pr.nama_kategori;

-- laporan: stok-menipis
-- Rak mana yang paling jauh di bawah ambang stok minimum? Contoh: @id_lokasi = 2.
SELECT p.id_persediaan, p.id_lokasi, l.kode_lokasi, p.id_produk, pr.sku,
       pr.nama_produk, p.kode_rak, p.stok_total, p.stok_disisihkan,
       p.stok_total - p.stok_disisihkan AS stok_tersedia, p.batas_stok_minimum,
       TRUE AS menipis, p.diperbarui_pada, u.nama_lengkap AS diperbarui_oleh
FROM persediaan AS p
JOIN lokasi AS l ON l.id_lokasi = p.id_lokasi
JOIN produk AS pr ON pr.id_produk = p.id_produk
JOIN pengguna_internal AS u ON u.id_pengguna = p.diperbarui_oleh
WHERE p.stok_total - p.stok_disisihkan <= p.batas_stok_minimum
  AND (@id_lokasi IS NULL OR p.id_lokasi = @id_lokasi)
ORDER BY stok_tersedia - p.batas_stok_minimum, p.id_lokasi, BINARY p.kode_rak, p.id_persediaan;

-- laporan: pegawai
-- Berapa transaksi dan penjualan bersih tiap pembuat nota? Contoh: @sampai = '2026-11-30'.
SELECT u.id_pengguna, u.nama_lengkap, COUNT(DISTINCT t.id_transaksi) AS jumlah_transaksi,
       SUM(t.jumlah_pembayaran) AS penjualan_bersih
FROM transaksi AS t
JOIN pengguna_internal AS u ON u.id_pengguna = t.created_by
WHERE t.status_transaksi = 'selesai' AND t.deleted_at IS NULL
  AND (@dari IS NULL OR t.tanggal_pembayaran >= @dari)
  AND (@sampai IS NULL OR @sampai = '9999-12-31'
       OR t.tanggal_pembayaran < DATE_ADD(@sampai, INTERVAL 1 DAY))
  AND (@id_lokasi IS NULL OR t.id_lokasi = @id_lokasi)
GROUP BY u.id_pengguna, u.nama_lengkap
ORDER BY penjualan_bersih DESC, u.nama_lengkap, u.id_pengguna;
