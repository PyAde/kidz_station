
from decimal import Decimal
from getpass import GetPassWarning

from fastapi.testclient import TestClient
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.checks.api.check_api_member import login
from app.checks.services.check_kasir_service import keadaan
from app.core.database import get_engine
from app.main import app
from app.models import Pelanggan, Persediaan, PenggunaInternal
from app.models.session import get_db
from app.schemas.kasir import NotaOut

BASE = "/api/internal"
NOTA = f"{BASE}/transaksi"
BARANG = f"{BASE}/kasir/produk"


def catat(kasus, respons, status, *, field=None, detail=None):
    kode = respons.status_code
    cocok = kode == status
    data = respons.json() if cocok else None
    if cocok and field is not None:
        errors = data.get("detail", [])
        cocok = isinstance(errors, list) and any(e["loc"][-1] == field for e in errors)
    if cocok and detail is not None:
        cocok = data.get("detail") == detail
    print(f"{kasus} | {status} | {kode} | {'OK' if cocok else 'GAGAL'}")
    if not cocok:
        raise AssertionError(kasus)
    return data


def nota(kasus, respons, status=200):
    isi = catat(kasus, respons, status)
    hasil = NotaOut.model_validate(isi)
    assert hasil.model_dump(mode="json") == isi, "Bentuk respons Nota berbeda dari kontrak"
    return hasil


def uji(client: TestClient, session: Session):
    print("Kasus | Diharapkan | Didapat | Hasil")
    catat("Tanpa token", client.get(BARANG), 401)
    catat("Buat nota tanpa token", client.post(NOTA, json={}), 401)
    staff = login(client, "hadi.tk01")
    catat("Staff ditolak dari kasir", client.get(BARANG, headers=staff), 403)
    catat("Staff ditolak saat membuat nota", client.post(NOTA, headers=staff, json={}), 403)
    owner = login(client, "fajar.owner")
    pegawai = login(client, "gita.tk01")
    pegawai_lain = login(client, "indah.tk02")
    lokasi = session.scalar(select(PenggunaInternal.id_lokasi).where(PenggunaInternal.nama_login == "gita.tk01"))
    lokasi_lain = session.scalar(select(PenggunaInternal.id_lokasi).where(PenggunaInternal.nama_login == "indah.tk02"))
    id_member = session.scalar(select(Pelanggan.id_pelanggan).where(
        Pelanggan.status_member == "aktif", Pelanggan.saldo_poin > 0,
    ).order_by(Pelanggan.id_pelanggan))
    id_rak_lain = session.scalar(select(Persediaan.id_persediaan).where(Persediaan.id_lokasi == lokasi_lain))
    assert lokasi is not None and lokasi_lain != lokasi and id_member and id_rak_lain, "Data contoh belum lengkap"

    pesan_owner = "Owner hanya dapat melihat nota"
    catat("Owner tidak dapat membuat nota", client.post(NOTA, headers=owner, json={}), 403, detail=pesan_owner)
    catat("Owner wajib memilih lokasi produk", client.get(BARANG, headers=owner), 422, field="id_lokasi")
    barang = catat("Produk lokasi karyawan", client.get(
        BARANG, headers=pegawai, params={"id_lokasi": lokasi_lain},
    ), 200)
    barang_owner = catat("Owner memilih lokasi produk", client.get(
        BARANG, headers=owner, params={"id_lokasi": lokasi},
    ), 200)
    assert barang == barang_owner and barang, "Lokasi karyawan tidak cocok dengan filter owner"
    stok = next(item for item in barang if item["stok_tersedia"] >= 2 and Decimal(item["harga_jual"]) > 0)
    usia = stok["rentang_usia"]
    cari = catat("Cari produk kasir", client.get(BARANG, headers=pegawai, params={"cari": stok["sku"]}), 200)
    assert stok in cari
    promo = catat("Daftar promo", client.get(f"{BASE}/promo", headers=pegawai), 200)
    metode = catat("Daftar metode", client.get(f"{BASE}/metode-pembayaran", headers=owner), 200)
    tunai = next(m for m in metode if m["nama_metode"].casefold() == "tunai")
    nontunai = next(m for m in metode if m != tunai)
    id_promo = promo[0]["id_promo"]

    draft = nota("Buat nota", client.post(NOTA, headers=pegawai, json={"id_pelanggan": None}), 201)
    assert draft.status_transaksi == "draft" and draft.id_lokasi == lokasi and draft.pelanggan is None
    url = f"{NOTA}/{draft.id_transaksi}"
    catat("Lokasi lain tidak bisa membuka nota", client.get(url, headers=pegawai_lain), 403)
    catat("Lokasi lain tidak bisa mengubah nota", client.patch(
        url, headers=pegawai_lain, json={"id_pelanggan": id_member},
    ), 403)
    assert nota("Owner membaca nota", client.get(url, headers=owner)) == draft
    catat("Owner tidak bisa mengubah nota", client.patch(url, headers=owner, json={}), 403, detail=pesan_owner)

    catat("Staff ditolak dari daftar nota", client.get(NOTA, headers=staff), 403)
    def id_daftar(header, **params):
        isi = catat(f"Daftar nota {params}", client.get(NOTA, headers=header, params=params), 200)
        return {baris["id_transaksi"]: baris for baris in isi["data"]}, isi["total"]
    milik_toko, _ = id_daftar(pegawai, status="draft", batas=100)
    assert draft.id_transaksi in milik_toko, "Draft baru tidak muncul di daftar toko sendiri"
    assert all(b["id_lokasi"] == lokasi for b in milik_toko.values()), "Daftar karyawan memuat lokasi lain"
    toko_lain, _ = id_daftar(pegawai_lain, id_lokasi=lokasi, batas=100)
    assert draft.id_transaksi not in toko_lain, "Karyawan toko lain melihat draft toko ini"
    semua_owner, total_owner = id_daftar(owner, id_lokasi=lokasi, batas=100)
    ringkas = semua_owner.get(draft.id_transaksi)
    assert ringkas and ringkas["jumlah_baris"] == 0 and Decimal(ringkas["total_bayar"]) == 0, \
        "Ringkasan draft kosong di daftar owner tidak sesuai"
    assert total_owner == len(semua_owner) or len(semua_owner) == 100, \
        "Total daftar owner tidak sama dengan jumlah data"

    tunai_cukup = {"id_metode_pembayaran": tunai["id_metode_pembayaran"], "uang_diterima": "9999999999.99"}
    catat("Tidak bisa menyelesaikan nota kosong", client.post(
        f"{url}/selesaikan", headers=pegawai, json=tunai_cukup,
    ), 409, detail="Nota belum berisi barang")
    draft = nota("Pasang member", client.patch(url, headers=pegawai, json={"id_pelanggan": id_member}))
    assert draft.pelanggan.id_pelanggan == id_member

    baris = {"id_persediaan": stok["id_persediaan"], "jumlah": 1, "usia_pengguna": usia["usia_awal"]}
    catat("Persediaan lokasi lain", client.post(
        f"{url}/baris", headers=pegawai, json=baris | {"id_persediaan": id_rak_lain},
    ), 422, field="id_persediaan")
    usia_salah = usia["usia_akhir"] + 1 if usia["usia_akhir"] is not None else usia["usia_awal"] - 1
    catat("Usia tidak sesuai", client.post(
        f"{url}/baris", headers=pegawai, json=baris | {"usia_pengguna": usia_salah},
    ), 422, field="usia_pengguna")
    catat("Jumlah melampaui stok", client.post(
        f"{url}/baris", headers=pegawai, json=baris | {"jumlah": stok["stok_tersedia"] + 1},
    ), 409, detail=f"Stok tidak cukup untuk {stok['sku']}")
    draft = nota("Tambah baris", client.post(f"{url}/baris", headers=pegawai, json=baris), 201)
    draft = nota("Gabungkan baris sama", client.post(f"{url}/baris", headers=pegawai, json=baris), 201)
    assert len(draft.baris) == 1 and draft.baris[0].jumlah == 2
    url_baris = f"{url}/baris/{draft.baris[0].no_baris}"
    draft = nota("Ubah jumlah", client.patch(url_baris, headers=pegawai, json={"jumlah": 1}))
    assert draft.baris[0].jumlah == 1
    draft = nota("Hapus baris", client.delete(url_baris, headers=pegawai))
    assert not draft.baris
    tanpa_usia = {key: nilai for key, nilai in baris.items() if key != "usia_pengguna"}
    draft = nota("Tambah baris tanpa usia", client.post(f"{url}/baris", headers=pegawai, json=tanpa_usia), 201)
    assert len(draft.baris) == 1 and draft.baris[0].usia_pengguna == usia["usia_awal"], "Usia otomatis bukan usia_awal"
    draft = nota("Tambahkan baris kembali", client.post(f"{url}/baris", headers=pegawai, json=baris), 201)
    assert len(draft.baris) == 1 and draft.baris[0].jumlah == 2, "Usia otomatis tidak bergabung dengan usia yang sama"
    url_baris = f"{url}/baris/{draft.baris[0].no_baris}"
    catat("Ubah usia di luar rentang", client.patch(
        url_baris, headers=pegawai, json={"usia_pengguna": usia_salah},
    ), 422, field="usia_pengguna")
    draft = nota("Ubah usia null diisi usia awal", client.patch(url_baris, headers=pegawai, json={"usia_pengguna": None}))
    assert draft.baris[0].usia_pengguna == usia["usia_awal"]
    url_promo = f"{url}/promo/{id_promo}"
    draft = nota("Pasang promo", client.put(url_promo, headers=pegawai))
    assert len(draft.promo) == 1
    draft = nota("Lepas promo", client.delete(url_promo, headers=pegawai))
    assert not draft.promo

    for kasus, data, field in (
        ("Poin melampaui batas", tunai_cukup | {
            "gunakan_poin": True, "poin_digunakan": draft.ringkasan.poin_maksimal + 1,
        }, "poin_digunakan"),
        ("Tunai kurang", tunai_cukup | {"uang_diterima": "0"}, "uang_diterima"),
        ("Nontunai tanpa referensi", {"id_metode_pembayaran": nontunai["id_metode_pembayaran"]}, "referensi_pembayaran"),
    ):
        catat(kasus, client.post(f"{url}/selesaikan", headers=pegawai, json=data), 422, field=field)
    selesai = nota("Selesaikan nota", client.post(f"{url}/selesaikan", headers=pegawai, json=tunai_cukup))
    assert selesai.status_transaksi == "selesai" and selesai.pembayaran.jumlah_pembayaran == selesai.ringkasan.total_bayar
    catat("Finalisasi ulang", client.post(
        f"{url}/selesaikan", headers=pegawai, json=tunai_cukup,
    ), 409, detail="Nota sudah selesai")
    catat("Nota selesai tidak dapat dibatalkan", client.post(f"{url}/batalkan", headers=pegawai), 409)
    baru = nota("Buat draft untuk pembatalan", client.post(NOTA, headers=pegawai, json={}), 201)
    batal = nota("Batalkan draft", client.post(f"{NOTA}/{baru.id_transaksi}/batalkan", headers=pegawai))
    assert batal.status_transaksi == "dibatalkan" and batal.pembayaran is None


def main() -> int:
    engine = get_engine()
    lulus = True
    with Session(engine) as session:
        awal = keadaan(session)
        session.commit = session.flush
        app.dependency_overrides[get_db] = lambda: session
        try:
            with TestClient(app, raise_server_exceptions=False) as client:
                uji(client, session)
        except AssertionError as error:
            print(f"GAGAL {error}")
            lulus = False
        finally:
            app.dependency_overrides.pop(get_db, None)
            session.rollback()
            with Session(engine) as cek:
                akhir = keadaan(cek)
            print(f"Rollback transaksi/detail/promo: {awal[0]} -> {akhir[0]}")
            print(f"Rollback stok dan saldo member: {'sama' if awal[1:] == akhir[1:] else 'berbeda'}")
    return int(not lulus or awal != akhir)


if __name__ == "__main__":
    try:
        raise SystemExit(main())
    except GetPassWarning:
        raise SystemExit("Gunakan terminal yang mendukung prompt password tersembunyi.") from None
    except Exception as error:
        raise SystemExit(f"Skrip gagal ({type(error).__name__}).") from None
