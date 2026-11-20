"""Chunking API: splits extracted text into chunks per configurable strategy."""
from fastapi import APIRouter
from pydantic import BaseModel, Field

from app.chunkers.registry import get_chunker, SUPPORTED_STRATEGIES

router = APIRouter(prefix="/chunking", tags=["chunking"])


class ChunkRequest(BaseModel):
    text: str = Field(min_length=1, max_length=5_000_000)
    strategy: str = "recursive"
    chunk_size: int = Field(default=1000, ge=100, le=8000)
    chunk_overlap: int = Field(default=150, ge=0, le=2000)
    min_chunk_length: int = Field(default=50, ge=0, le=1000)


@router.post("")
async def chunk(req: ChunkRequest) -> dict:
    if req.strategy not in SUPPORTED_STRATEGIES:
        from fastapi import HTTPException
        raise HTTPException(status_code=400, detail=f"unsupported strategy: {req.strategy}")
    chunker = get_chunker(req.strategy)
    chunks = chunker.chunk(req.text, req.chunk_size, req.chunk_overlap, req.min_chunk_length)
    return {"chunk_count": len(chunks), "chunks": chunks}
