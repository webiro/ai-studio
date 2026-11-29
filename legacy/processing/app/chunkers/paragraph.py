"""Paragraph-based chunking: one paragraph per chunk; long paragraphs fall back to recursive split."""
from .base import Chunker
from .recursive import RecursiveChunker, _split_long_paragraph


class ParagraphChunker(Chunker):
    def __init__(self) -> None:
        self._recursive = RecursiveChunker()

    def chunk(self, text: str, chunk_size: int, chunk_overlap: int, min_chunk_length: int) -> list[dict]:
        import re

        out: list[str] = []
        for para in re.split(r"\n\s*\n", text):
            para = para.strip()
            if not para:
                continue
            if len(para) <= chunk_size:
                out.append(para)
            else:
                out.extend(_split_long_paragraph(para, chunk_size, chunk_overlap))
        return [
            {"index": i, "text": c}
            for i, c in enumerate(out)
            if len(c) >= min_chunk_length
        ]
