from abc import ABC, abstractmethod


class Chunker(ABC):
    @abstractmethod
    def chunk(self, text: str, chunk_size: int, chunk_overlap: int, min_chunk_length: int) -> list[dict]:
        """Return [{"index": int, "text": str}, ...]."""
