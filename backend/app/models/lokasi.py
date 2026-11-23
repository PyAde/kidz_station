from typing import TYPE_CHECKING

from sqlalchemy import (
    Boolean, 
    CheckConstraint, 
    Integer, 
    String, 
    UniqueConstraint,
    text ,
)

from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.models.base import Base

if TYPE_CHECKING:
    from app.models.pengguna_internal import PenggunaInternal
    from app.models.persediaan import Persediaan
    from app.models.transaksi import Transaksi

class Lokasi(Base): 
    __tablename__ = "lokasi"
    
    __table_args__ =(
        UniqueConstraint("kode_lokasi", name="uq_lokasi_kode"), 
        CheckConstraint(
            "jenis_lokasi IN ('Toko', 'Gudang')",
            name="ck_lokasi_jenis",
        ),
        CheckConstraint("aktif IN (0, 1)", name="ck_lokasi_aktif"),
        {"mysql_engine" : "InnoDB"}
    )
    id_lokasi : Mapped[int] = mapped_column(
        Integer, primary_key=True, autoincrement=True 
    )
    kode_lokasi : Mapped[str] = mapped_column(
        String(20), nullable=False
    )
    nama_lokasi : Mapped[str] = mapped_column(
        String(100) , nullable=False
    )
    jenis_lokasi : Mapped[str] = mapped_column(
        String(10), nullable=False, server_default="Toko"
    )
    alamat_lokasi : Mapped[str] = mapped_column(
        String(255) , nullable=False 
    )
    no_telepon : Mapped[str | None] = mapped_column(
        String(20), nullable=True
    )
    aktif: Mapped[bool] = mapped_column(
        Boolean, nullable=False, server_default=text("1")
    )

    daftar_pengguna: Mapped[list["PenggunaInternal"]] = relationship(
        back_populates="lokasi"
    )

    daftar_persediaan: Mapped[list["Persediaan"]] = relationship(   
        back_populates="lokasi"
    )

    daftar_transaksi: Mapped[list["Transaksi"]] = relationship(
        back_populates="lokasi"
    )
