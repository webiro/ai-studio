"""Chunkers registry — pluggable strategies."""
from .base import Chunker
from .recursive import RecursiveChunker
from .fixed import FixedChunker
from .paragraph import ParagraphChunker

SUPPORTED_STRATEGIES: set[str] = {"recursive", "fixed", "paragraph"}

_REGISTRY: dict[str, Chunker] = {
    "recursive": RecursiveChunker(),
    "fixed": FixedChunker(),
    "paragraph": ParagraphChunker(),
}


def get_chunker(strategy: str) -> Chunker:
    return _REGISTRY[strategy]
