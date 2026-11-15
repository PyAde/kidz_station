from sqlalchemy import (
    CheckConstraint, 
    Computed, 
    Integer, 
    String , 
    UniqueConstraint, 
)

from sqlalchemy.orm import Mapped, mapped_column
from app.models.base import Base 

class RentangUsia(Base): 
    __tablename__ = "rentang_usia"
    
    __table_args__ = (
        UniqueConstraint("usia_awal", "batas_akhir_umur" , name="uq_rentang_usia"),
        CheckConstraint("usia_awal >=0 ", name="ck_rentang_awal"),
        CheckConstraint(
            "usia_akhir IS NULL OR usia_akhir >= usia_awal",
            name="ck_rentang_akhir"
        ),
        {"mysql_engine" : "InnoDB"},
    )
    
    id_rentang_usia: Mapped[int] = mapped_column(
        Integer, primary_key=True, autoincrement=True
    )
    
    usia_awal : Mapped[int | None] = mapped_column(
        Integer, nullable=True,
    )
    usia_akhir: Mapped[int | None] = mapped_column(
        Integer, nullable=True,
    )
    batas_akhir_umur : Mapped[str | None] = mapped_column(
        String(20), 
        Computed(
            "COALESCE(CAST(usia_akhir AS char(10)), 'tidak_ada' )",
            persisted=True,
        ),
        nullable=True, 
    )