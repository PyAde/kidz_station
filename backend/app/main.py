"""Pintu masuk aplikasi FastAPI Kidz Station.

Jalankan dari folder backend:
    uvicorn app.main:app --reload

Tidak ada create_all/drop_all di sini: tabel sudah ada di database.
"""

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.katalog import router as katalog_router
from app.core.config import get_settings

settings = get_settings()

app = FastAPI(title="Kidz Station API")


app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_methods=["GET"],
    allow_headers=["*"],
)

app.include_router(katalog_router)
