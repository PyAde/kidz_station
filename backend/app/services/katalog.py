from sqlalchemy.orm import Session

from app.dao.lokasi import daftar_toko_aktif
from app.dao.produk import (
    ambil_produk_dijual,
    daftar_produk_dijual,
    stok_per_toko,
    total_stok_toko,
)
from app.dao.rentang_usia import daftar_rentang_usia, rentang_yang_memuat
from app.schemas.lokasi import StokTokoOut, TokoOut
from app.schemas.produk import ProdukDasarOut, ProdukDetailOut, ProdukKatalogOut
from app.schemas.rentang_usia import RentangUsiaOut


def daftar_katalog(session: Session, umur: int | None = None) -> list[ProdukKatalogOut]:

    if umur is not None and umur < 0:
        raise ValueError("umur tidak boleh negatif")

    produk = daftar_produk_dijual(session)

    if umur is not None:
        id_rentang_cocok = {r.id_rentang_usia for r in rentang_yang_memuat(session, umur)}
        produk = [p for p in produk if p.id_rentang_usia in id_rentang_cocok]


    stok = total_stok_toko(session, [p.id_produk for p in produk])

    return [
        ProdukKatalogOut(
            **ProdukDasarOut.model_validate(p).model_dump(),
            stok_tersedia=stok[p.id_produk],
        )
        for p in produk
    ]


def detail_produk(session: Session, id_produk: int) -> ProdukDetailOut | None:

    p = ambil_produk_dijual(session, id_produk)
    if p is None:
        return None

    toko_per_id = {t.id_lokasi: t for t in daftar_toko_aktif(session)}
    rincian = [
        StokTokoOut(
            **TokoOut.model_validate(toko_per_id[baris.id_lokasi]).model_dump(),
            stok_tersedia=baris.stok_tersedia,
        )
        for baris in stok_per_toko(session, id_produk)
    ]

    return ProdukDetailOut(
        **ProdukDasarOut.model_validate(p).model_dump(),
        stok_tersedia=sum(t.stok_tersedia for t in rincian),
        stok_per_toko=rincian,
    )


def daftar_toko(session: Session) -> list[TokoOut]:

    return [TokoOut.model_validate(t) for t in daftar_toko_aktif(session)]


def daftar_rentang(session: Session) -> list[RentangUsiaOut]:

    return [RentangUsiaOut.model_validate(r) for r in daftar_rentang_usia(session)]
