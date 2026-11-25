"""Bandingkan kolom, primary key, dan nama constraint tanpa mengubah database."""

import re
from typing import Any

from sqlalchemy import (
    Boolean,
    CheckConstraint,
    Numeric,
    Table,
    UniqueConstraint,
    inspect,
)
from sqlalchemy.dialects import mysql
from sqlalchemy.engine import Inspector
from sqlalchemy.types import TypeEngine

from app.core.database import get_engine
from app.models import Base


def ringkas_tipe(tipe: TypeEngine[Any]) -> str:
    """Samakan alias tipe MySQL tanpa menghilangkan ukuran dan presisinya."""
    if isinstance(tipe, Boolean):
        return "TINYINT"  # Boolean di model dipetakan ke kolom TINYINT 0/1

    nama = str(tipe.compile(dialect=mysql.dialect()))
    nama = re.sub(r"^INTEGER\b", "INT", nama)
    nama = re.sub(r"^NUMERIC\b", "DECIMAL", nama)
    # Lebar tampilan integer hasil refleksi, misalnya INT(11), bukan kapasitas.
    nama = re.sub(r"^(TINYINT|SMALLINT|MEDIUMINT|INT|BIGINT)\(\d+\)", r"\1", nama)
    if isinstance(tipe, Numeric):
        nama = nama.replace(", ", ",")
    return nama


def ringkas_ekspresi(ekspresi: str) -> list[str]:
    """Abaikan format SQL, tetapi pertahankan isi literal seperti 'tidak ada'."""
    token = re.findall(
        r"'(?:''|\\.|[^'\\])*'|\"(?:\"\"|\\.|[^\"\\])*\"|`(?:``|[^`])*`"
        r"|[a-zA-Z_][a-zA-Z_0-9]*|\d+|[^\s]",
        ekspresi,
    )
    token = [
        bagian if bagian.startswith(("'", '"')) else bagian.strip("`").lower()
        for bagian in token
    ]
    # MySQL menambahkan charset pada CAST AS CHAR saat merefleksikan ekspresi.
    # Koneksi proyek memakai utf8mb4; charset lain tetap dianggap berbeda.
    indeks = 0
    while indeks < len(token) - 1:
        if token[indeks:indeks + 2] == ["charset", "utf8mb4"]:
            del token[indeks:indeks + 2]
        else:
            indeks += 1

    # Hapus hanya kurung yang membungkus seluruh ekspresi.
    while token and token[0] == "(" and token[-1] == ")":
        kedalaman = 0
        for indeks, bagian in enumerate(token):
            kedalaman += (bagian == "(") - (bagian == ")")
            if kedalaman == 0 and indeks < len(token) - 1:
                break
        else:
            token = token[1:-1]
            continue
        break
    return token


def bandingkan_himpunan(
    label: str, di_model: set[str], di_db: set[str], beda: list[str]
) -> None:
    if di_model - di_db:
        beda.append(f"{label} hanya di model   : {sorted(di_model - di_db)}")
    if di_db - di_model:
        beda.append(f"{label} hanya di database: {sorted(di_db - di_model)}")


def periksa_tabel(insp: Inspector, tabel: Table) -> list[str]:
    beda: list[str] = []
    nama = tabel.name

    # 1. Kolom: nama, urutan, tipe, nullable, autoincrement, dan generated column
    kolom_db = {k["name"]: k for k in insp.get_columns(nama)}
    nama_model = [k.name for k in tabel.columns]
    if nama_model != list(kolom_db):
        beda.append(f"Urutan/nama kolom: model {nama_model} vs database {list(kolom_db)}")

    for kolom in tabel.columns:
        info = kolom_db.get(kolom.name)
        if info is None:
            continue
        tipe_model, tipe_db = ringkas_tipe(kolom.type), ringkas_tipe(info["type"])
        if tipe_model != tipe_db:
            beda.append(f"{kolom.name}: tipe model {tipe_model} vs database {tipe_db}")
        if bool(kolom.nullable) != bool(info["nullable"]):
            beda.append(
                f"{kolom.name}: nullable model {kolom.nullable} vs database {info['nullable']}"
            )
        if "autoincrement" in info:
            otomatis_model = kolom is tabel.autoincrement_column
            if otomatis_model != bool(info["autoincrement"]):
                beda.append(
                    f"{kolom.name}: autoincrement model {otomatis_model} "
                    f"vs database {info['autoincrement']}"
                )

        computed_model = kolom.computed
        computed_db = info.get("computed")
        if (computed_model is None) != (computed_db is None):
            beda.append(
                f"{kolom.name}: generated column model {computed_model is not None} "
                f"vs database {computed_db is not None}"
            )
        elif computed_model is not None and computed_db is not None:
            ekspresi_model = str(computed_model.sqltext)
            ekspresi_db = computed_db["sqltext"]
            if ringkas_ekspresi(ekspresi_model) != ringkas_ekspresi(ekspresi_db):
                beda.append(
                    f"{kolom.name}: ekspresi generated model {ekspresi_model!r} "
                    f"vs database {ekspresi_db!r}"
                )
            if "persisted" in computed_db:
                # MySQL memakai VIRTUAL jika persisted tidak ditentukan.
                tersimpan_model = bool(computed_model.persisted)
                if tersimpan_model != computed_db["persisted"]:
                    beda.append(
                        f"{kolom.name}: generated STORED model {tersimpan_model} "
                        f"vs database {computed_db['persisted']}"
                    )

    # 2. Primary key
    pk_model = [k.name for k in tabel.primary_key.columns]
    pk_db = insp.get_pk_constraint(nama)["constrained_columns"]
    if pk_model != pk_db:
        beda.append(f"Primary key: model {pk_model} vs database {pk_db}")

    # 3. Nama constraint: UNIQUE, FOREIGN KEY, dan CHECK
    bandingkan_himpunan(
        "UNIQUE",
        {
            str(c.name)
            for c in tabel.constraints
            if isinstance(c, UniqueConstraint) and isinstance(c.name, str)
        },
        {str(u["name"]) for u in insp.get_unique_constraints(nama) if u["name"]},
        beda,
    )
    bandingkan_himpunan(
        "FOREIGN KEY",
        {
            str(fk.name)
            for fk in tabel.foreign_key_constraints
            if isinstance(fk.name, str)
        },
        {str(fk["name"]) for fk in insp.get_foreign_keys(nama) if fk["name"]},
        beda,
    )
    try:
        check_db = {str(c["name"]) for c in insp.get_check_constraints(nama) if c["name"]}
    except NotImplementedError:
        check_db = None
        beda.append("CHECK belum diperiksa: dialek database tidak mendukung inspeksinya")
    if check_db is not None:
        bandingkan_himpunan(
            "CHECK",
            {
                str(c.name)
                for c in tabel.constraints
                if isinstance(c, CheckConstraint) and isinstance(c.name, str)
            },
            check_db,
            beda,
        )

    return beda


def main() -> None:
    engine = get_engine()
    try:
        insp = inspect(engine)
        tabel_db = set(insp.get_table_names())

        # Inspeksi tidak membutuhkan pengurutan dependensi foreign key.
        for tabel in sorted(Base.metadata.tables.values(), key=lambda tabel: tabel.name):
            if tabel.name not in tabel_db:
                print(f"[TIDAK ADA] {tabel.name}: tabel tidak ditemukan di database")
                continue
            beda = periksa_tabel(insp, tabel)
            if not beda:
                print(f"[COCOK]  {tabel.name}")
            else:
                print(f"[BEDA]   {tabel.name}")
                for baris in beda:
                    print(f"         - {baris}")

        belum = sorted(tabel_db - set(Base.metadata.tables))
        print(
            f"\nTabel di database yang belum punya model ({len(belum)}): "
            f"{', '.join(belum) or '-'}"
        )
    finally:
        engine.dispose()


if __name__ == "__main__":
    main()
