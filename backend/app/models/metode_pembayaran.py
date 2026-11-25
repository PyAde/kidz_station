from typing import TYPE_CHECKING

from sqlalchemy import Integer, String, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.models.base import Base

if TYPE_CHECKING:
    from app.models.transaksi import Transaksi


class MetodePembayaran(Base):
    __tablename__ = "metode_pembayaran"

    __table_args__ = (
        UniqueConstraint("nama_metode", name="uq_metode_pembayaran_nama"),
        {
            "mysql_engine": "InnoDB"
        },
    )

    id_metode_pembayaran: Mapped[int] = mapped_column(
        Integer, primary_key=True, autoincrement=True
    )
    nama_metode: Mapped[str] = mapped_column(
        String(30), nullable=False
    )

    daftar_transaksi: Mapped[list["Transaksi"]] = relationship(
        back_populates="metode_pembayaran"
    )
