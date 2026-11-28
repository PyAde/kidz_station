from pydantic import ValidationError
from sqlalchemy.orm import Session

from app.dao.pelanggan import daftar_pelanggan, hitung_pelanggan
from app.models.session import get_engine
from app.schemas.member import DaftarMemberOut, MemberBaruIn, MemberOut


def main() -> None:
    with Session(get_engine()) as session:
        data = [MemberOut.model_validate(p) for p in daftar_pelanggan(session, batas=2)]
        hasil = DaftarMemberOut(data=data, total=hitung_pelanggan(session))
        print(hasil.model_dump_json(indent=2))

    print("\nInput valid :", MemberBaruIn.model_validate({
        "nama_pelanggan": "  Komang Ayu  ",
        "no_telepon": "081277778888",
    }))

    for contoh in [{"nama_pelanggan": "   ", "no_telepon": "081277778888"},
                   {"nama_pelanggan": "Ayu", "no_telepon": "0812"}]:
        try:
            MemberBaruIn.model_validate(contoh)
            print("TIDAK ditolak:", contoh)
        except ValidationError as e:
            print("Ditolak (422):", contoh, "->", e.errors()[0]["msg"])


if __name__ == "__main__":
    main()
    
    
