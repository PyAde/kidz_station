from sqlalchemy import Integer, String, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column

from app.models.base import Base 

class MetodePembayaran(Base):
    __tablename__ = "metode_pembayaran"
    
    __table_args__ = (
        UniqueConstraint("nama_metode", name="uq_metode_pembayaran_nama"),
        {
            "mysql_engine": "InnoDB"
        },
    )

    id_metode_pembayaran: Mapped[int] = mapped_column(
        Integer, primary_key=True, auto_increment=True
    )
    nama_metode: Mapped[str] = mapped_column(
        String(30), nullable=False
    )