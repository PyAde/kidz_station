"""Pintu masuk aplikasi FastAPI Kidz Station.

Jalankan dari folder backend:
    uvicorn app.main:app --reload

Tidak ada create_all/drop_all di sini: tabel sudah ada di database.
"""

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api import auth, kasir, katalog, laporan, member, persediaan, produk
from app.core.config import get_settings

settings = get_settings()

app = FastAPI(title="Kidz Station API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_methods=["GET", "POST", "PATCH", "PUT", "DELETE"],
    allow_headers=["*"],  # termasuk Authorization: Bearer <token>
)

app.include_router(katalog.router)
app.include_router(auth.router)
app.include_router(member.router)
app.include_router(produk.router)
app.include_router(persediaan.router)
app.include_router(laporan.router)
app.include_router(kasir.router)
