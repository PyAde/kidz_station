import time

from app.core.keamanan import HASH_CADANGAN, buat_hash_password, cocokkan_password


def main() -> None:
    hash_1 = buat_hash_password("rahasia-uji-123")
    hash_2 = buat_hash_password("rahasia-uji-123")

    print("format argon2id      :", hash_1.startswith("$argon2id$"))
    print("salt beda tiap hash  :", hash_1 != hash_2)
    print("password benar cocok :", cocokkan_password("rahasia-uji-123", hash_1))
    print("password salah ditolak:", not cocokkan_password("rahasia-uji-124", hash_1))
    print("hash cadangan valid  :", HASH_CADANGAN.startswith("$argon2id$"))

    mulai = time.perf_counter()
    cocokkan_password("apa-saja", hash_1)
    print(f"waktu satu verifikasi: {(time.perf_counter() - mulai) * 1000:.0f} ms")


if __name__ == "__main__":
    main()