"""Persian normalization endpoint."""
from fastapi import APIRouter
from pydantic import BaseModel, Field

from app.normalizers.persian import normalize

router = APIRouter(prefix="/normalize", tags=["normalize"])


class NormalizeRequest(BaseModel):
    text: str = Field(min_length=1, max_length=5_000_000)


@router.post("")
async def normalize_text(req: NormalizeRequest) -> dict:
    return {"normalized": normalize(req.text)}
