from datetime import datetime
from decimal import Decimal
from typing import TYPE_CHECKING

from sqlalchemy import (
    Boolean,
    CheckConstraint,
    DateTime,
    ForeignKey,
    Integer,
    Numeric,
    String,
    UniqueConstraint,
    text,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.models.base import Base

if TYPE_CHECKING:
    from app.models.detail_transaksi import DetailTransaksi
    from app.models.lokasi import Lokasi
    from app.models.metode_pembayaran import MetodePembayaran
    from app.models.pelanggan import Pelanggan
    from app.models.pengguna_internal import PenggunaInternal
    from app.models.transaksi_promo import TransaksiPromo


class Transaksi(Base):
    __tablename__ = "transaksi"
    __table_args__ = (
        UniqueConstraint("nomor_nota", name="uq_transaksi_nomor_nota"),
        CheckConstraint(
            "status_transaksi IN ('draft', 'selesai', 'dibatalkan')",
            name="ck_transaksi_status",
        ),
        CheckConstraint(
            "(updated_by IS NULL) = (updated_at IS NULL)",
            name="ck_transaksi_audit_update",
        ),
        CheckConstraint(
            "(deleted_by IS NULL) = (deleted_at IS NULL)",
            name="ck_transaksi_audit_delete",
        ),
        CheckConstraint("poin_ditawarkan IN (0, 1)", name="ck_transaksi_tawaran"),
        CheckConstraint(
            "status_penggunaan_poin IN "
            "('belum_dipilih', 'gunakan', 'tidak_gunakan', 'tidak_berlaku')",
            name="ck_transaksi_keputusan",
        ),
        CheckConstraint(
            "poin_digunakan >= 0 AND poin_diperoleh >= 0 AND potongan_poin >= 0",
            name="ck_transaksi_poin",
        ),
        CheckConstraint(
            "(saldo_poin_sebelum IS NULL OR saldo_poin_sebelum >= 0) "
            "AND (saldo_poin_sesudah IS NULL OR saldo_poin_sesudah >= 0)",
            name="ck_transaksi_saldo",
        ),
        CheckConstraint(
            "jumlah_pembayaran IS NULL OR jumlah_pembayaran >= 0",
            name="ck_transaksi_jumlah_bayar",
        ),
        CheckConstraint(
            "status_transaksi <> 'selesai' OR ("
            "id_metode_pembayaran IS NOT NULL "
            "AND tanggal_pembayaran IS NOT NULL "
            "AND jumlah_pembayaran IS NOT NULL "
            "AND dikonfirmasi_pada IS NOT NULL "
            "AND status_penggunaan_poin <> 'belum_dipilih')",
            name="ck_transaksi_selesai",
        ),
        {"mysql_engine": "InnoDB"},
    )

    id_transaksi: Mapped[int] = mapped_column(
        Integer, primary_key=True, autoincrement=True
    )
    nomor_nota: Mapped[str] = mapped_column(String(30), nullable=False)
    tanggal_transaksi: Mapped[datetime] = mapped_column(
        DateTime, nullable=False, server_default=text("CURRENT_TIMESTAMP")
    )
    id_lokasi: Mapped[int] = mapped_column(
        Integer,
        ForeignKey("lokasi.id_lokasi", name="fk_transaksi_lokasi"),
        nullable=False,
    )

    id_pelanggan: Mapped[int | None] = mapped_column(
        Integer,
        ForeignKey("pelanggan.id_pelanggan", name="fk_transaksi_pelanggan"),
        nullable=True,
    )
    status_transaksi: Mapped[str] = mapped_column(
        String(15), nullable=False, server_default=text("'draft'")
    )

    created_by: Mapped[int] = mapped_column(
        Integer,
        ForeignKey("pengguna_internal.id_pengguna", name="fk_transaksi_pembuat"),
        nullable=False,
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime, nullable=False, server_default=text("CURRENT_TIMESTAMP")
    )
    updated_by: Mapped[int | None] = mapped_column(
        Integer,
        ForeignKey("pengguna_internal.id_pengguna", name="fk_transaksi_pengubah"),
        nullable=True,
    )
    updated_at: Mapped[datetime | None] = mapped_column(DateTime, nullable=True)
    deleted_by: Mapped[int | None] = mapped_column(
        Integer,
        ForeignKey("pengguna_internal.id_pengguna", name="fk_transaksi_penghapus"),
        nullable=True,
    )
    deleted_at: Mapped[datetime | None] = mapped_column(DateTime, nullable=True)

    poin_ditawarkan: Mapped[bool] = mapped_column(
        Boolean, nullable=False, server_default=text("0")
    )
    status_penggunaan_poin: Mapped[str] = mapped_column(
        String(20), nullable=False, server_default=text("'belum_dipilih'")
    )
    dikonfirmasi_pada: Mapped[datetime | None] = mapped_column(
        DateTime, nullable=True
    )
    saldo_poin_sebelum: Mapped[int | None] = mapped_column(Integer, nullable=True)
    poin_digunakan: Mapped[int] = mapped_column(
        Integer, nullable=False, server_default=text("0")
    )
    poin_diperoleh: Mapped[int] = mapped_column(
        Integer, nullable=False, server_default=text("0")
    )
    saldo_poin_sesudah: Mapped[int | None] = mapped_column(Integer, nullable=True)
    potongan_poin: Mapped[Decimal] = mapped_column(
        Numeric(12, 2), nullable=False, server_default=text("0.00")
    )


    id_metode_pembayaran: Mapped[int | None] = mapped_column(
        Integer,
        ForeignKey(
            "metode_pembayaran.id_metode_pembayaran", name="fk_transaksi_metode"
        ),
        nullable=True,
    )
    tanggal_pembayaran: Mapped[datetime | None] = mapped_column(
        DateTime, nullable=True
    )
    jumlah_pembayaran: Mapped[Decimal | None] = mapped_column(
        Numeric(12, 2), nullable=True
    )
    referensi_pembayaran: Mapped[str | None] = mapped_column(
        String(100), nullable=True
    )

    lokasi: Mapped["Lokasi"] = relationship(back_populates="daftar_transaksi")
    pelanggan: Mapped["Pelanggan | None"] = relationship(
        back_populates="daftar_transaksi"
    )
    metode_pembayaran: Mapped["MetodePembayaran | None"] = relationship(
        back_populates="daftar_transaksi"
    )

    pembuat: Mapped["PenggunaInternal"] = relationship(
        foreign_keys=[created_by], back_populates="transaksi_dibuat"
    )
    pengubah: Mapped["PenggunaInternal | None"] = relationship(
        foreign_keys=[updated_by], back_populates="transaksi_diubah"
    )
    penghapus: Mapped["PenggunaInternal | None"] = relationship(
        foreign_keys=[deleted_by], back_populates="transaksi_dihapus"
    )

    daftar_detail: Mapped[list["DetailTransaksi"]] = relationship(
        back_populates="transaksi", order_by="DetailTransaksi.no_baris"
    )
    daftar_promo: Mapped[list["TransaksiPromo"]] = relationship(
        back_populates="transaksi"
    )

    def __repr__(self) -> str:
        return (
            f"Transaksi(id_transaksi={self.id_transaksi!r}, "
            f"nomor_nota={self.nomor_nota!r}, "
            f"status_transaksi={self.status_transaksi!r})"
        )
