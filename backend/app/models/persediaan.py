from datetime import datetime
from decimal import Decimal
from typing import TYPE_CHECKING 

from sqlalchemy import (
    TIMESTAMP, 
    CheckConstraint,
    FetchedValue, 
    ForeignKey, 
    Index, 
    Integer, 
    Numeric, 
    String , 
    UniqueConstraint, 
    text
)

from sqlalchemy.orm import Mapped, mapped_column, relationship
from app.models.base import Base 

if TYPE_CHECKING:
    from app.models.detail_transaksi import DetailTransaksi
    from app.models.lokasi import Lokasi
    from app.models.pengguna_internal import PenggunaInternal
    from app.models.produk import Produk
    

class Persediaan(Base):
    __tablename__ = "persediaan"
    __table_args__= (
        UniqueConstraint("id_lokasi", "kode_rak", "id_produk", name="uq_persediaan_posisi"), 
        Index("fk_persediaan_produk", "id_produk"), 
        CheckConstraint("stok_total >= 0", name="ck_persediaan_stok_total"), 
        CheckConstraint(
            "stok_disisihkan >= 0 AND stok_disisihkan <= stok_total", 
            name="ck_persediaan_disisihkan",
        ),
        CheckConstraint(
            "batas_stok_minimum >= 0" , name="ck_persediaan_batas_stok"
        ),
        CheckConstraint(
            "biaya_rata_rata >= 0", name="ck_persediaan_biaya"
        ),
        {"mysql_engine" : "InnoDB"}
    )
    id_persediaan : Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    id_lokasi : Mapped[int] = mapped_column(
        Integer, 
        ForeignKey("lokasi.id_lokasi", name="fk_persediaan_lokasi"),
        nullable=False 
    )
    id_produk : Mapped[int] = mapped_column(
        Integer, 
        ForeignKey("produk.id_produk", name="fk_persediaan_produk"),
        nullable=False
    )
    kode_rak : Mapped[str] = mapped_column(String(20), nullable=False)
    stok_total : Mapped[int] = mapped_column(Integer, nullable=False, server_default=text("0"))
    stok_disisihkan : Mapped[int] = mapped_column(Integer, nullable=False, server_default=text("0"))
    batas_stok_minimum : Mapped[int] = mapped_column(Integer, nullable=False, server_default=text("0"))
    biaya_rata_rata : Mapped[Decimal] = mapped_column(
        Numeric(14,4) , nullable=False, server_default=text("0.0000")
    )
    diperbarui_oleh : Mapped[int] = mapped_column(
        Integer, 
        ForeignKey("pengguna_internal.id_pengguna", name="fk_persediaan_pengubah"),
        nullable=False
    )
    diperbarui_pada : Mapped[datetime] = mapped_column(
        TIMESTAMP, 
        nullable=False, 
        server_default=text("CURRENT_TIMESTAMP"), 
        server_onupdate=FetchedValue()
    )
    
    lokasi: Mapped["Lokasi"] = relationship(back_populates="daftar_persediaan")
    produk : Mapped["Produk"] = relationship(back_populates="daftar_persediaan")
    pengubah : Mapped["PenggunaInternal"] = relationship(back_populates="persediaan_diperbarui")
    daftar_detail : Mapped[list["DetailTransaksi"]] = relationship(back_populates="persediaan")
    
    @property
    def stok_tersedia(self) -> int : 
        return self.stok_total - self.stok_disisihkan
