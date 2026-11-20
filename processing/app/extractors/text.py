"""Plain text, Markdown and HTML extractors."""
import chardet

from .base import Extractor


class TextExtractor(Extractor):
    def extract(self, data: bytes) -> dict:
        encoding = chardet.detect(data[:64 * 1024])["encoding"] or "utf-8"
        text = data.decode(encoding, errors="replace")
        return {
            "sections": [{"type": "paragraph", "text": line} for line in text.splitlines() if line.strip()],
            "raw_text": text,
            "meta": {"encoding": encoding},
        }


class MarkdownExtractor(TextExtractor):
    pass  # markdown is readable text; structure is retained by the chunker's heading rules


class HtmlExtractor(Extractor):
    def extract(self, data: bytes) -> dict:
        from bs4 import BeautifulSoup

        encoding = chardet.detect(data[:64 * 1024])["encoding"] or "utf-8"
        soup = BeautifulSoup(data.decode(encoding, errors="replace"), "html.parser")
        for tag in soup(["script", "style", "noscript"]):
            tag.decompose()
        text = soup.get_text(separator="\n")
        lines = [ln.strip() for ln in text.splitlines() if ln.strip()]
        return {
            "sections": [{"type": "paragraph", "text": ln} for ln in lines],
            "raw_text": "\n".join(lines),
            "meta": {"title": soup.title.string.strip() if soup.title and soup.title.string else None},
        }
