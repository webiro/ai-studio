"""Extractor registry — pluggable per file type."""
from .base import Extractor
from .pdf import PdfExtractor
from .docx import DocxExtractor
from .excel import ExcelExtractor, CsvExtractor
from .text import TextExtractor, HtmlExtractor, MarkdownExtractor

SUPPORTED_TYPES: set[str] = {"pdf", "docx", "doc", "txt", "csv", "xlsx", "xls", "html", "md"}

_REGISTRY: dict[str, Extractor] = {
    "pdf": PdfExtractor(),
    "docx": DocxExtractor(),
    # .doc (legacy binary) has no reliable pure-python parser — reject with clear error
    "doc": TextExtractor(),  # fallback: attempt plain decode, will usually fail validation upstream
    "txt": TextExtractor(),
    "md": MarkdownExtractor(),
    "html": HtmlExtractor(),
    "csv": CsvExtractor(),
    "xlsx": ExcelExtractor(),
    "xls": ExcelExtractor(),  # openpyxl reads xlsx only; xls handled with error message
}


def get_extractor(ext: str) -> Extractor:
    return _REGISTRY[ext]
