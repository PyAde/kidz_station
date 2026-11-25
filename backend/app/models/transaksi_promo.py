from decimal import Decimal
from typing import TYPE_CHECKING

from sqlalchemy import CheckConstraint, ForeignKey, Integer, Numeric
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.models.base import Base

if TYPE_CHECKING:
    from app.models.promo import Promo
    from app.models.transaksi import Transaksi


class TransaksiPromo(Base):
    """Association object: promo yang dipakai di satu transaksi beserta potongan aktualnya.

    Bukan many-to-many sederhana, karena `nominal_potongan` adalah hasil hitung
    saat transaksi itu terjadi dan tidak boleh dihitung ulang dari definisi promo.
    """

    __tablename__ = "transaksi_promo"
    __table_args__ = (
        CheckConstraint("nominal_potongan >= 0", name="ck_transaksi_promo_potongan"),
        {"mysql_engine": "InnoDB"},
    )

    # PK gabungan (id_transaksi, id_promo): satu promo paling banyak sekali per transaksi.
    id_transaksi: Mapped[int] = mapped_column(
        Integer,
        ForeignKey("transaksi.id_transaksi", name="fk_transaksi_promo_transaksi"),
        primary_key=True,
        autoincrement=False,
    )
    id_promo: Mapped[int] = mapped_column(
        Integer,
        ForeignKey("promo.id_promo", name="fk_transaksi_promo_promo"),
        primary_key=True,
        autoincrement=False,
    )
    nominal_potongan: Mapped[Decimal] = mapped_column(Numeric(12, 2), nullable=False)

    transaksi: Mapped["Transaksi"] = relationship(back_populates="daftar_promo")
    promo: Mapped["Promo"] = relationship(back_populates="daftar_transaksi")

    def __repr__(self) -> str:
        return (
            f"TransaksiPromo(id_transaksi={self.id_transaksi!r}, "
            f"id_promo={self.id_promo!r}, "
            f"nominal_potongan={self.nominal_potongan!r})"
        )
