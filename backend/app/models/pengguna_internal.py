from typing import TYPE_CHECKING

from sqlalchemy import (
    Boolean,
    CheckConstraint,
    ForeignKey,
    Index,
    Integer,
    String,
    UniqueConstraint,
    text,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.models.base import Base

if TYPE_CHECKING:
    from app.models.lokasi import Lokasi
    from app.models.persediaan import Persediaan
    from app.models.transaksi import Transaksi

class PenggunaInternal(Base):
    __tablename__ = "pengguna_internal"
    __table_args__ = (
        UniqueConstraint("nama_login", name="uq_pengguna_internal_nama_login"),
        Index("fk_pengguna_internal_lokasi", "id_lokasi"),
        CheckConstraint(
            "status_jabatan IN (0, 1)", name="ck_pengguna_internal_status"
        ),
        CheckConstraint(
            "peran_akses IN ('owner', 'staff', 'karyawan')",
            name="ck_pengguna_internal_peran",
        ),
        CheckConstraint(
            "(peran_akses = 'owner' AND id_lokasi IS NULL) "
            "OR (peran_akses IN ('staff', 'karyawan') AND id_lokasi IS NOT NULL)",
            name="ck_pengguna_internal_penempatan",
        ),
        CheckConstraint(
            "CHAR_LENGTH(TRIM(nama_login)) > 0",
            name="ck_pengguna_internal_nama_login",
        ),
        {"mysql_engine": "InnoDB"},
    )

    id_pengguna: Mapped[int] = mapped_column(
        Integer, primary_key=True, autoincrement=True
    )
    nama_lengkap: Mapped[str] = mapped_column(String(100), nullable=False)
    jabatan: Mapped[str] = mapped_column(String(50), nullable=False)
    
    status_jabatan: Mapped[bool] = mapped_column(
        Boolean, nullable=False, server_default=text("1")
    )
    nama_login: Mapped[str] = mapped_column(String(50), nullable=False)
    password_hash: Mapped[str] = mapped_column(String(255), nullable=False)
    peran_akses: Mapped[str] = mapped_column(String(12), nullable=False)
    id_lokasi: Mapped[int | None] = mapped_column(
        Integer,
        ForeignKey("lokasi.id_lokasi", name="fk_pengguna_internal_lokasi"),
        nullable=True,
    )

    lokasi: Mapped["Lokasi | None"] = relationship(back_populates="daftar_pengguna")
    
    persediaan_diperbarui : Mapped[list["Persediaan"]] = relationship(back_populates="pengubah")

    transaksi_dibuat: Mapped[list["Transaksi"]] = relationship(
        foreign_keys="Transaksi.created_by", back_populates="pembuat"
    )
    transaksi_diubah: Mapped[list["Transaksi"]] = relationship(
        foreign_keys="Transaksi.updated_by", back_populates="pengubah"
    )
    transaksi_dihapus: Mapped[list["Transaksi"]] = relationship(
        foreign_keys="Transaksi.deleted_by", back_populates="penghapus"
    )

    def __repr__(self) -> str:

        return (
            f"PenggunaInternal(id_pengguna={self.id_pengguna!r}, "
            f"nama_login={self.nama_login!r}, peran_akses={self.peran_akses!r})"
        )
