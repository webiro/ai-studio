"""Recursive character chunking: split by paragraph → sentence → word → hard cut.

Preserves paragraph boundaries and headings whenever possible; falls back to
word-level splitting only when a paragraph exceeds chunk_size on its own.
"""
import re

from .base import Chunker

SENTENCE_SPLIT = re.compile(r"(?<=[.!؟?…])\s+")
HEADING_RE = re.compile(r"^#{1,6}\s", re.MULTILINE)


class RecursiveChunker(Chunker):
    def chunk(self, text: str, chunk_size: int, chunk_overlap: int, min_chunk_length: int) -> list[dict]:
        chunks: list[str] = []
        current: list[str] = []
        current_len = 0

        for para in _split_paragraphs(text):
            para = para.strip()
            if not para:
                continue
            if len(para) > chunk_size:
                if current:
                    chunks.append("\n".join(current))
                    current, current_len = [], 0
                chunks.extend(_split_long_paragraph(para, chunk_size, chunk_overlap))
                continue
            if current_len + len(para) + 1 > chunk_size:
                chunks.append("\n".join(current))
                # carry overlap tail into the next chunk
                tail = _tail(chunks[-1], chunk_overlap)
                current, current_len = ([tail] if tail else []), len(tail)
            current.append(para)
            current_len += len(para) + 1

        if current:
            chunks.append("\n".join(current))

        return [
            {"index": i, "text": c}
            for i, c in enumerate(chunks)
            if len(c.strip()) >= min_chunk_length
        ]


def _split_paragraphs(text: str) -> list[str]:
    """Paragraphs split on blank lines; headings start their own paragraph."""
    parts = re.split(r"\n\s*\n", text)
    out: list[str] = []
    for part in parts:
        if HEADING_RE.search(part):
            for line in part.splitlines():
                if line.strip():
                    out.append(line.strip())
        else:
            out.append(part)
    return out


def _split_long_paragraph(para: str, chunk_size: int, overlap: int) -> list[str]:
    sentences = SENTENCE_SPLIT.split(para)
    out: list[str] = []
    buf = ""
    for sent in sentences:
        if len(buf) + len(sent) + 1 > chunk_size and buf:
            out.append(buf.strip())
            tail = _tail(buf, overlap)
            buf = (tail + " " if tail else "") + sent
        else:
            buf = (buf + " " + sent).strip()
        # single sentence longer than chunk_size → hard word-level cut
        while len(buf) > chunk_size:
            out.append(buf[:chunk_size].strip())
            buf = _tail(buf[:chunk_size], overlap) + " " + buf[chunk_size:].strip()
            buf = buf.strip()
    if buf.strip():
        out.append(buf.strip())
    return out


def _tail(text: str, overlap: int) -> str:
    if overlap <= 0:
        return ""
    return text[-overlap:].strip()
