"""Excel/CSV extraction that keeps header→value mapping per row (critical for RAG answers)."""
import csv
import io

from .base import Extractor


class ExcelExtractor(Extractor):
    def extract(self, data: bytes) -> dict:
        import openpyxl

        wb = openpyxl.load_workbook(io.BytesIO(data), read_only=True, data_only=True)
        sheets: list[dict] = []
        parts: list[str] = []
        for s_idx, sheet in enumerate(wb.worksheets, start=1):
            rows_out: list[dict] = []
            header: list[str] | None = None
            for r_idx, row in enumerate(sheet.iter_rows(values_only=True), start=1):
                cells = ["" if v is None else str(v) for v in row]
                if header is None:
                    header = cells
                    continue
                mapping = {header[c]: cells[c] for c in range(min(len(header), len(cells))) if header[c]}
                rows_out.append({"row_number": r_idx, "values": cells, "mapping": mapping})
                parts.append(" | ".join(f"{k}: {v}" for k, v in mapping.items() if v))
            sheets.append({
                "sheet_name": sheet.title,
                "sheet_number": s_idx,
                "headers": header or [],
                "rows": rows_out,
                "row_count": len(rows_out),
            })
        wb.close()
        return {
            "sheets": sheets,
            "raw_text": "\n".join(parts),
            "meta": {"sheet_count": len(sheets)},
        }


class CsvExtractor(Extractor):
    def extract(self, data: bytes) -> dict:
        import chardet

        encoding = chardet.detect(data[:64 * 1024])["encoding"] or "utf-8"
        text = data.decode(encoding, errors="replace")
        reader = csv.reader(io.StringIO(text))
        rows = list(reader)
        header = rows[0] if rows else []
        rows_out = []
        for r_idx, cells in enumerate(rows[1:], start=2):
            mapping = {header[c]: cells[c] for c in range(min(len(header), len(cells))) if header[c]}
            rows_out.append({"row_number": r_idx, "values": cells, "mapping": mapping})
        return {
            "sheets": [{"sheet_name": "csv", "sheet_number": 1, "headers": header,
                        "rows": rows_out, "row_count": len(rows_out)}],
            "raw_text": text,
            "meta": {"encoding": encoding, "row_count": len(rows_out)},
        }
