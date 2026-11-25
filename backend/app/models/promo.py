from decimal import Decimal
from typing import TYPE_CHECKING

from sqlalchemy import (
    CheckConstraint,
    Integer,
    Numeric,
    String
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.models import Base

if TYPE_CHECKING:
    from app.models.transaksi_promo import TransaksiPromo


class Promo(Base):
    __tablename__ = "promo"
    __table_args__ = (
        CheckConstraint(
            "jenis_diskon IN ('persen', 'nominal')",
            name="ck_promo_jenis",
        ),
        CheckConstraint(
            "nilai_diskon > 0 AND (jenis_diskon <> 'persen' OR nilai_diskon <= 100)",
            name="ck_promo_nilai",
        ),
        {
            "mysql_engine": "InnoDB"
        }
    )
    id_promo : Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    nama_promo : Mapped[str] = mapped_column(String(100), nullable=False)
    jenis_diskon : Mapped[str] = mapped_column(String(20), nullable=False)
    nilai_diskon : Mapped[Decimal] = mapped_column(Numeric(12, 2), nullable=False)

    daftar_transaksi : Mapped[list["TransaksiPromo"]] = relationship(back_populates="promo")