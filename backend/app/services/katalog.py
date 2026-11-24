from sqlalchemy.orm import Session

from app.dao.lokasi import daftar_toko_aktif
from app.dao.produk import (
    ambil_produk_dijual, 
    daftar_produk_dijual, 
    stok_per_toko,
    total_stok_toko
)
from app.dao.rentang_usia import daftar_rentang_usia, rentang_yang_memuat 
