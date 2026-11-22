from decimal import Decimal
from typing import TYPE_CHECKING

from sqlalchemy import (
    CheckConstraint, 
    ForeignKey, 
    Index, 
    Integer, 
    Numeric, 
    String, 
    UniqueConstraint,
)

from sqlalchemy.orm import Mapped , mapped_column, relationship

from app.models.base import Base

if TYPE_CHECKING: 
    from app.models.rentang_usia import RentangUsia
    from app.models.persediaan import Persediaan

class Produk(Base):
    __tablename__ = "produk"
    __table_args__ = (
        UniqueConstraint("sku", name="uq_produk_sku"),
        Index("fk_produk_rentang", "id_rentang_usia"), 
        CheckConstraint("harga_jual >= 0", name="ck_produk_harga"), 
        CheckConstraint(
            "status_produk IN ('Dijual' , 'Tidak Dijual' )", 
            name="ck_produk_status"
        ),
        {"mysql_engine" : "InnoDB"},
    )
    id_produk: Mapped[int] = mapped_column(
        Integer, primary_key=True, autoincrement=True
    )
    nama_kategori: Mapped[str] = mapped_column(String(100), nullable=False)
    id_rentang_usia: Mapped[int] = mapped_column(
        Integer,
        ForeignKey(
            "rentang_usia.id_rentang_usia",
            name="fk_produk_rentang",
        ),
        nullable=False,
    )
    sku:Mapped[str] = mapped_column(String(50), nullable=False)
    nama_produk : Mapped[str] = mapped_column(String(150), nullable=False)
    merek: Mapped[str] = mapped_column(String(100), nullable=False)
    jenis_kelamin_sasaran: Mapped[str] = mapped_column(
        String(20), nullable=False, server_default="Semua"
    )
    harga_jual : Mapped[Decimal] = mapped_column(Numeric(12,2) , nullable=False)
    status_produk : Mapped[str] = mapped_column(
        String(20), nullable=False, server_default="Dijual"
    )
    rentang_usia : Mapped["RentangUsia"] = relationship(
        back_populates="daftar_produk"
    )
    daftar_persediaan: Mapped[list["Persediaan"]] = relationship(back_populates="produk")