"""Fixed-size chunking with word-boundary preference and optional overlap."""
from .base import Chunker


class FixedChunker(Chunker):
    def chunk(self, text: str, chunk_size: int, chunk_overlap: int, min_chunk_length: int) -> list[dict]:
        chunks: list[str] = []
        start = 0
        n = len(text)
        while start < n:
            end = min(start + chunk_size, n)
            if end < n:
                # back off to the last whitespace so words aren't cut in half
                ws = text.rfind(" ", start, end)
                if ws > start + chunk_size // 2:
                    end = ws
            piece = text[start:end].strip()
            if piece:
                chunks.append(piece)
            if end >= n:
                break
            start = max(end - chunk_overlap, start + 1)
        return [
            {"index": i, "text": c}
            for i, c in enumerate(chunks)
            if len(c) >= min_chunk_length
        ]
