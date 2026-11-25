from pwdlib import PasswordHash

_hasher = PasswordHash.recommended()

def buat_hash_password(password: str) -> str: 
    return _hasher.hash(password)

def cocokkan_password(password: str, password_hash: str) -> bool:
    return _hasher.verify(password, password_hash)

HASH_CADANGAN = buat_hash_password("password_cadangan_tidak_digunakan")