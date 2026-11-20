"""AI Studio Processing Service — FastAPI entrypoint.

Lightweight by design: no model downloads, no OCR at import time.
All heavy work happens per-request, bounded by resource settings sent from Laravel.
"""
from fastapi import FastAPI

from app.api.routes import chunking, extraction, health, normalize

app = FastAPI(title="AI Studio Processing Service", version="0.1.0")

app.include_router(health.router)
app.include_router(extraction.router)
app.include_router(chunking.router)
app.include_router(normalize.router)
