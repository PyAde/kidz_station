from datetime import date
from typing import TYPE_CHECKING

from sqlalchemy import (
    CheckConstraint,
    Date,
    Integer,
    String,
    UniqueConstraint,
    text,
)

from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.models.base import Base

if TYPE_CHECKING:
    from app.models.transaksi import Transaksi


class Pelanggan(Base):
    __tablename__ = "pelanggan"
    __table_args__ = (
        UniqueConstraint("nomor_member", name="uq_pelanggan_member"),
        UniqueConstraint("no_telepon", name="uq_pelanggan_telepon"),
        CheckConstraint(
            "status_member IN ('aktif', 'nonaktif')",
            name="ck_pelanggan_status"
        ),
        CheckConstraint(
            "saldo_poin >= 0", name="ck_pelanggan_saldo"
        ),
        {
            "mysql_engine" : "InnoDB"
        }
    )
    id_pelanggan : Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    nomor_member : Mapped[str] = mapped_column(String(30), nullable=False)
    nama_pelanggan : Mapped[str] = mapped_column(String(100), nullable=False)
    no_telepon : Mapped[str] = mapped_column(String(20), nullable=False)
    tanggal_lahir : Mapped[date | None] = mapped_column(Date, nullable=True)
    tanggal_daftar : Mapped[date] = mapped_column(Date, nullable=False)
    status_member : Mapped[str] = mapped_column(String(15), nullable=False, server_default='aktif')
    saldo_poin : Mapped[int] = mapped_column(Integer, nullable=False, server_default=text('0'))

    daftar_transaksi : Mapped[list["Transaksi"]] = relationship(back_populates="pelanggan")
