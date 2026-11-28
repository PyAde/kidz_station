"""Pintu masuk aplikasi FastAPI Kidz Station.

Jalankan dari folder backend:
    uvicorn app.main:app --reload

Tidak ada create_all/drop_all di sini: tabel sudah ada di database.
"""

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api import auth, katalog, member
from app.core.config import get_settings

settings = get_settings()

app = FastAPI(title="Kidz Station API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_methods=["GET", "POST"],  # POST untuk /api/auth/login
    allow_headers=["*"],  # termasuk Authorization: Bearer <token>
)

app.include_router(katalog.router)
app.include_router(auth.router)
app.include_router(member.router)
