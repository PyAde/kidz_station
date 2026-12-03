# Aturan bisnis kasir Kidz Station

## Akses, lokasi, dan nota

- Karyawan membuat dan mengubah nota pada toko aktif tempatnya bertugas. Gudang tidak melayani penjualan. Karyawan dapat melanjutkan draft pegawai lain pada toko yang sama.
- Owner dapat membaca nota dari semua lokasi. Perubahan oleh owner mendapat 403 dengan pesan `Owner hanya dapat melihat nota`. Data pendukung kasir tersedia bagi karyawan dan owner. Owner memilih toko melalui `id_lokasi` untuk pencarian barang.
- Nomor nota berbentuk `KODE_LOKASI-YYYYMMDD-NNNN`, misalnya `TK01-20261128-0001`. Urutan dimulai dari 0001 setiap hari per toko. Backend memakai nomor terakhir. Jika INSERT berbenturan, lakukan rollback penuh untuk memperbarui snapshot REPEATABLE READ, lalu coba nomor berikutnya hingga tiga percobaan.
- Setiap perubahan mengunci nota dengan `FOR UPDATE` dan hanya menerima draft dengan `deleted_at` kosong. Kondisi lain mendapat 409 dengan pesan `Nota sudah tidak berstatus draft`. Perubahan mencatat `updated_by` dan `updated_at`. Pembuatan mencatat pengguna login sebagai `created_by`.

## Barang dan stok

- Barang harus berstatus `Dijual` dan berasal dari persediaan di lokasi nota. Jumlah harus positif.
- Usia pengguna bersifat opsional pada request tambah dan ubah baris (revisi 3 Desember 2026). Kolom `detail_transaksi.usia_pengguna` tetap `NOT NULL` dengan CHECK `>= 0`; struktur database tidak berubah.
  - Jika usia tidak dikirim atau `null`, backend mengisi kolom dengan `usia_awal` rentang usia produk pada persediaan yang dipilih, tanpa pengecekan rentang. Nilai ini adalah isian bawaan, bukan usia anak yang sebenarnya.
  - Jika usia dikirim, nilainya harus `>= 0` dan berada dalam rentang produk, termasuk kedua batasnya. Jika batas usia akhir kosong, usia dapat melebihi batas awal. Usia di luar rentang mendapat 422 dengan pesan yang menyebutkan rentangnya.
  - Pada ubah baris, field usia yang tidak dikirim mempertahankan nilai lama, `null` mengisi ulang dengan `usia_awal`, dan angka diperiksa terhadap rentang seperti di atas.
- Saat menambah baris, simpan `produk.harga_jual` sebagai `harga_satuan` dan `persediaan.biaya_rata_rata` sebagai `biaya_per_produk`. Potongan satuan harus berada di antara nol dan harga satuan.
- Tambahan dengan persediaan, usia, harga satuan, dan potongan satuan yang sama menambah kuantitas baris yang sudah ada. Usia yang dibandingkan adalah nilai yang tersimpan, termasuk hasil isian otomatis, sehingga baris tanpa usia bergabung dengan baris yang usianya sama dengan `usia_awal` produk. Baris berbeda memakai nomor baris berikutnya.
- Total unit dari satu persediaan pada nota harus muat dalam `stok_total - stok_disisihkan`. Jika jumlah melebihi stok yang tersedia ketika menambah atau mengubah barang, kembalikan 409. Draft tidak mengurangi atau menyisihkan stok.

## Ringkasan dan promo

Backend menghitung uang dengan `Decimal` dan membulatkan ke rupiah terdekat memakai `ROUND_HALF_UP`.

| Nilai | Perhitungan |
| --- | --- |
| Subtotal | Jumlah dari `jumlah × harga_satuan` |
| Potongan barang | Jumlah dari `jumlah × potongan_per_produk` |
| Dasar promo | Subtotal dikurangi potongan barang |
| Potongan promo | Jumlah potongan seluruh promo, paling banyak sebesar dasar promo |
| Sisa tagihan | Dasar promo dikurangi potongan promo |
| Potongan poin | Poin digunakan dikali Rp100 |
| Total bayar | Sisa tagihan dikurangi potongan poin |

Setiap promo persen dihitung dari dasar promo yang sama. Promo nominal memakai nilai diskonnya. Alokasikan potongan dari ID promo terkecil dan batasi promo yang melewati dasar promo sebesar sisa yang masih tersedia. Simpan alokasi aktual pada `transaksi_promo.nominal_potongan`. Hitung ulang saat baris atau promo berubah dan saat menyelesaikan nota. Nilai aktual pada nota selesai menjadi snapshot.

## Member dan poin

- `id_pelanggan` boleh kosong. Untuk nonmember dan member nonaktif, status poin `tidak_berlaku`, tawaran, poin dan potongan nol, serta saldo sebelum dan sesudah kosong.
- Member aktif dapat memakai maksimal nilai terkecil antara saldo dan `floor(sisa_tagihan / 100)`. Poin boleh dipakai sebagian dan tidak ada minimal belanja selain batas nilai yang bisa ditukar.
- Member aktif dengan saldo lebih dari nol mendapat tawaran poin. Pilihan request menghasilkan `gunakan` atau `tidak_gunakan`. Jika `gunakan_poin` bernilai false, `poin_digunakan` wajib nol.
- Member aktif dengan saldo nol tidak mendapat tawaran poin dan statusnya `tidak_berlaku`. Semua member aktif mendapat `floor(total_bayar / 10000)` poin.
- Saat finalisasi, simpan saldo sebelum, poin digunakan, potongan poin, dan poin diperoleh. Saldo sesudah sama dengan saldo sebelum dikurangi poin digunakan lalu ditambah poin diperoleh.

## Finalisasi dan pembatalan

Jalankan finalisasi dalam satu transaksi database.

1. Kunci nota dan pastikan statusnya draft. Nota kosong gagal dengan 409 `Nota belum berisi barang`. Finalisasi kedua atas nota selesai gagal dengan 409 `Nota sudah selesai`.
2. Kunci persediaan yang digunakan menurut urutan ID untuk mengurangi risiko deadlock. Validasi jumlah per persediaan terhadap stok terkini. Kekurangan stok gagal dengan 409 `Stok tidak cukup untuk <SKU>`. Kurangi `stok_total` dan catat pengubah dari sesi login.
3. Hitung ulang promo dan ringkasan. Kunci baris pelanggan untuk membaca status dan saldo terkini. Jika poin yang digunakan melebihi batas, kembalikan 422. Perbarui saldo member aktif dan snapshot poin pada nota.
4. Pastikan metode pembayaran terdaftar. Tunai mewajibkan `uang_diterima` paling sedikit sebesar total bayar. Nilai itu hanya untuk menghitung kembalian di frontend. Metode lain mewajibkan `referensi_pembayaran`. Kegagalan validasi mendapat 422. Simpan total bayar sebagai `jumlah_pembayaran` dan isi `dikonfirmasi_pada` serta `tanggal_pembayaran` dengan waktu yang sama.
5. Ubah status menjadi `selesai`, catat audit, lalu commit. Kegagalan pada tahap mana pun mengembalikan perubahan finalisasi sehingga nota tetap draft.

Pembatalan hanya untuk draft dan mengubah status menjadi `dibatalkan`. Pengembalian stok tidak diperlukan karena stok draft belum dikurangi. Nota selesai menolak pembatalan dengan 409.

Lihat bentuk request dan respons lengkap di [Kontrak API](KONTRAK_API.md#5-kasir-no-11).
