"""DOCX extraction preserving headings, paragraphs, tables and document order."""
import io

from docx import Document

from .base import Extractor


class DocxExtractor(Extractor):
    def extract(self, data: bytes) -> dict:
        doc = Document(io.BytesIO(data))
        sections: list[dict] = []
        parts: list[str] = []

        for block in _iter_block_items(doc):
            if block["type"] == "heading":
                sections.append({"type": "heading", "level": block["level"], "text": block["text"]})
                parts.append(block["text"])
            elif block["type"] == "paragraph":
                if block["text"].strip():
                    sections.append({"type": "paragraph", "text": block["text"]})
                    parts.append(block["text"])
            else:  # table
                sections.append({"type": "table", "rows": block["rows"]})
                parts.append("\n".join("\t".join(r) for r in block["rows"]))

        return {
            "sections": sections,
            "raw_text": "\n\n".join(p for p in parts if p.strip()),
            "meta": {"section_count": len(sections)},
        }


def _iter_block_items(doc):
    """Yield headings, paragraphs and tables in document order."""
    from docx.table import Table
    from docx.text.paragraph import Paragraph
    from docx.oxml.ns import qn

    body = doc.element.body
    for child in body.iterchildren():
        if child.tag == qn("w:p"):
            para = Paragraph(child, doc)
            style = (para.style.name or "").lower()
            if style.startswith("heading"):
                try:
                    level = int(style.split()[-1])
                except ValueError:
                    level = 1
                yield {"type": "heading", "level": level, "text": para.text.strip()}
            else:
                yield {"type": "paragraph", "text": para.text}
        elif child.tag == qn("w:tbl"):
            table = Table(child, doc)
            rows = [[cell.text.strip() for cell in row.cells] for row in table.rows]
            yield {"type": "table", "rows": rows}
