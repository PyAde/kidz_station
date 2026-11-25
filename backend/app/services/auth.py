from pwdlib.exceptions import UnknownHashError
from sqlalchemy.orm import Session

from app.core.keamanan import HASH_CADANGAN, cocokkan_password
from app.dao.pengguna_internal import cari_by_nama_login
from app.models import PenggunaInternal
from app.schemas.auth import PenggunaSayaOut


class LoginGagal(Exception):
    pass


class AkunNonaktif(Exception):
    pass


def _password_cocok(password: str, password_hash: str) -> bool:

    try:
        return cocokkan_password(password, password_hash)
    except UnknownHashError:
        return False


def autentikasi(session: Session, nama_login: str, password: str) -> PenggunaInternal:

    pengguna = cari_by_nama_login(session, nama_login.strip())

    if pengguna is None:
      
        _password_cocok(password, HASH_CADANGAN)
        raise LoginGagal("nama login atau password salah")

    if not _password_cocok(password, pengguna.password_hash):
        raise LoginGagal("nama login atau password salah")


    if not pengguna.status_jabatan:
        raise AkunNonaktif("akun tidak aktif")

    return pengguna


def profil(pengguna: PenggunaInternal) -> PenggunaSayaOut:
    """Data pengguna yang aman dikirim ke klien (tanpa password_hash)."""
    return PenggunaSayaOut.model_validate(pengguna)
