from datetime import date 
from sqlalchemy import (
    CheckConstraint, 
    Date,
    Integer , 
    String , 
    UniqueConstraint,
    text
)

from sqlalchemy.orm import Mapped, mapped_column

from app.models.base import Base 

class Pelanggan(Base): 
    __tablename__ = "pelanggan"
    __table_args__ = (
        UniqueConstraint("nomor_member", name="uq_pelanggan_member"),
        CheckConstraint(
            "status_member IN ('aktif', 'nonaktif')",
            name="ck_pelanggan_status"
        ),
        CheckConstraint(
            "saldo_poin >=0 " 
        )
    )