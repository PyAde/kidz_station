from decimal import Decimal
from typing import TYPE_CHECKING

from sqlalchemy import (
    CheckConstraint,
    ForeignKey,
    Index,
    Integer,
    Numeric,
    text,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.models.base import Base

if TYPE_CHECKING:
    from app.models.persediaan import Persediaan
    from app.models.transaksi import Transaksi


class DetailTransaksi(Base):
    __tablename__ = "detail_transaksi"
    __table_args__ = (
        Index("fk_detail_persediaan", "id_persediaan"),
        CheckConstraint("no_baris > 0", name="ck_detail_baris"),
        CheckConstraint("jumlah > 0", name="ck_detail_jumlah"),
        CheckConstraint("harga_satuan >= 0", name="ck_detail_harga"),
        CheckConstraint("usia_pengguna >= 0", name="ck_detail_usia"),
        CheckConstraint("biaya_per_produk >= 0", name="ck_detail_biaya"),
        CheckConstraint(
            "potongan_per_produk >= 0 AND potongan_per_produk <= harga_satuan",
            name="ck_detail_diskon",
        ),
        {"mysql_engine": "InnoDB"},
    )

    # PK gabungan (id_transaksi, no_baris): keduanya diisi aplikasi, bukan AUTO_INCREMENT.
    id_transaksi: Mapped[int] = mapped_column(
        Integer,
        ForeignKey("transaksi.id_transaksi", name="fk_detail_transaksi"),
        primary_key=True,
        autoincrement=False,
    )
    no_baris: Mapped[int] = mapped_column(
        Integer,
        primary_key=True,
        autoincrement=False,
    )
    id_persediaan: Mapped[int] = mapped_column(
        Integer,
        ForeignKey("persediaan.id_persediaan", name="fk_detail_persediaan"),
        nullable=False,
    )
    jumlah: Mapped[int] = mapped_column(Integer, nullable=False)
    harga_satuan: Mapped[Decimal] = mapped_column(Numeric(12, 2), nullable=False)
    usia_pengguna: Mapped[int] = mapped_column(Integer, nullable=False)
    biaya_per_produk: Mapped[Decimal] = mapped_column(
        Numeric(14, 4), nullable=False, server_default=text("0.0000")
    )
    potongan_per_produk: Mapped[Decimal] = mapped_column(
        Numeric(12, 2), nullable=False, server_default=text("0.00")
    )

    transaksi: Mapped["Transaksi"] = relationship(back_populates="daftar_detail")
    persediaan: Mapped["Persediaan"] = relationship(back_populates="daftar_detail")

    def __repr__(self) -> str:
        return (
            f"DetailTransaksi(id_transaksi={self.id_transaksi!r}, "
            f"no_baris={self.no_baris!r}, "
            f"id_persediaan={self.id_persediaan!r}, "
            f"jumlah={self.jumlah!r})"
        )
