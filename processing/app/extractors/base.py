"""Extractor base class. Extractors return structured text preserving layout metadata."""
from abc import ABC, abstractmethod


class Extractor(ABC):
    @abstractmethod
    def extract(self, data: bytes) -> dict:
        """Return {"pages" | "sections" | "rows": [...], "raw_text": str, "meta": {...}}."""
