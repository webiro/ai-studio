"""Extraction API: accepts an uploaded file, returns extracted structured text.

Extraction is streaming-friendly and bounded: callers send one file per request
and Laravel's queue guarantees only `max_concurrent_jobs` requests are in flight.
"""
from typing import Optional

from fastapi import APIRouter, File, Form, HTTPException, UploadFile

from app.extractors.registry import get_extractor, SUPPORTED_TYPES

router = APIRouter(prefix="/extraction", tags=["extraction"])

MAX_UPLOAD_BYTES = 100 * 1024 * 1024  # hard cap; Laravel settings may set a lower one


@router.post("")
async def extract(file: UploadFile = File(...), mime_hint: Optional[str] = Form(None)) -> dict:
    ext = (file.filename or "").rsplit(".", 1)[-1].lower()
    if ext not in SUPPORTED_TYPES:
        raise HTTPException(status_code=415, detail=f"unsupported file type: .{ext}")

    extractor = get_extractor(ext)
    data = await file.read()
    if len(data) > MAX_UPLOAD_BYTES:
        raise HTTPException(status_code=413, detail="file too large")

    try:
        result = extractor.extract(data)
    except Exception as exc:  # noqa: BLE001 — report extraction failures as 422 with detail
        raise HTTPException(status_code=422, detail=f"extraction failed: {exc}") from exc

    return {"filename": file.filename, "kind": ext, **result}
