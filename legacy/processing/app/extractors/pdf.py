"""PDF extraction with page tracking and a text-presence probe.

OCR is intentionally NOT implemented here — if a page has no text layer, it is
reported in meta; Laravel decides whether to schedule OCR as a separate job.
"""
import io

from pypdf import PdfReader

from .base import Extractor


class PdfExtractor(Extractor):
    def extract(self, data: bytes) -> dict:
        reader = PdfReader(io.BytesIO(data))
        pages: list[dict] = []
        empty_pages: list[int] = []
        for i, page in enumerate(reader.pages, start=1):
            text = (page.extract_text() or "").strip()
            if not text:
                empty_pages.append(i)
            pages.append({"page_number": i, "text": text})

        raw = "\n\n".join(p["text"] for p in pages if p["text"])
        return {
            "pages": pages,
            "raw_text": raw,
            "meta": {
                "page_count": len(pages),
                "empty_pages": empty_pages,
                "needs_ocr": bool(empty_pages),
            },
        }
