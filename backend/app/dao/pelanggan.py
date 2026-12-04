from sqlalchemy import delete, exists, func, select
from sqlalchemy.orm import Session

from app.models.pelanggan import Pelanggan
from app.models.transaksi import Transaksi

def ambil_pelanggan(session: Session, id_pelanggan:int) -> Pelanggan | None:
    return session.get(Pelanggan, id_pelanggan)


def kunci_pelanggan(session: Session, id_pelanggan: int) -> Pelanggan | None:
    query = (
        select(Pelanggan)
        .where(Pelanggan.id_pelanggan == id_pelanggan)
        .with_for_update()
        .execution_options(populate_existing=True)
    )
    return session.scalar(query)

def cari_by_nomor_member(session: Session, nomor_member: str) -> Pelanggan | None:
    query = select(Pelanggan).where(Pelanggan.nomor_member == nomor_member)
    return session.scalar(query)

def cari_by_telepon(session : Session, no_telepon: str) -> Pelanggan | None: 
    query = select(Pelanggan).where(Pelanggan.no_telepon == no_telepon)
    return session.scalar(query)    

def tambah_pelanggan(session : Session , pelanggan : Pelanggan) -> Pelanggan: 
    session.add(pelanggan)
    session.flush()
    return pelanggan

def daftar_pelanggan(session: Session, batas: int = 50, offset: int = 0) -> list[Pelanggan]:
    query = (
        select(Pelanggan)
        .order_by(Pelanggan.id_pelanggan.desc())
        .limit(batas)
        .offset(offset)
    )
    return list(session.scalars(query))


def hitung_pelanggan(session: Session) -> int:
    return session.scalar(select(func.count()).select_from(Pelanggan)) or 0


def ubah_status_pelanggan(session: Session, pelanggan: Pelanggan, status_member: str) -> None:
    pelanggan.status_member = status_member
    session.flush()


def pelanggan_punya_transaksi(session: Session, id_pelanggan: int) -> bool:
    # Termasuk nota draft, dibatalkan, dan terhapus logis: FK tetap merujuk member.
    query = select(exists().where(Transaksi.id_pelanggan == id_pelanggan))
    return bool(session.scalar(query))


def hapus_pelanggan(session: Session, id_pelanggan: int) -> int:
    # DELETE langsung, bukan session.delete(): relasi daftar_transaksi bisa membuat ORM
    # mengosongkan transaksi.id_pelanggan (nullable) secara diam-diam. Dengan cara ini,
    # member yang masih dirujuk nota ditolak FK database (error 1451).
    hasil = session.execute(
        delete(Pelanggan)
        .where(Pelanggan.id_pelanggan == id_pelanggan)
        .execution_options(synchronize_session=False)
    )
    return hasil.rowcount


def nomor_member_terakhir(session: Session) -> str | None:
    query = (
        select(Pelanggan.nomor_member)
        .where(Pelanggan.nomor_member.like("M-%"))
        .order_by(Pelanggan.nomor_member.desc())
        .limit(1)
    )
    return session.scalar(query)
