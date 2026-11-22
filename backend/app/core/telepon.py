import re 

POLA_TELEPON = re.compile(r"08[0-9]{8,11}")
PEMISAH = re.compile(r"[\s\-.()]")

def normalisasi_telepon(teks: str) -> str:
    """Ubah masukan menjadi format simpan, misalnya 081234567890.

    Contoh yang diterima:
    - "0812-3456-7890"   -> "081234567890"
    - "0812 3456 7890"   -> "081234567890"
    - "+62 812 3456 7890" -> "081234567890"

    Memunculkan ValueError jika hasilnya bukan nomor yang diawali 08.
    """
    angka = PEMISAH.sub("", teks.strip())

    if angka.startswith("+62"):
        angka = "0" + angka[3:]
    elif angka.startswith("62"):
        angka = "0" + angka[2:]

    if not POLA_TELEPON.fullmatch(angka):
        raise ValueError(
            "Nomor telepon harus berupa angka yang diawali 08, "
            "misalnya 081234567890."
        )
    return angka



#  Test 
if __name__ == "__main__":
    contoh = [
        "081234567890",
        "0812-3456-7890",
        "0812 3456 7890",
        "+62 812 3456 7890",
        "6281234567890",
        "12345",
        "0812-abc-7890",
        "",
    ]
    for masukan in contoh:
        try:
            print(f"{masukan!r:24} -> {normalisasi_telepon(masukan)}")
        except ValueError as galat:
            print(f"{masukan!r:24} -> DITOLAK: {galat}")