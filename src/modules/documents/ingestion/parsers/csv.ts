import Papa from "papaparse"
import { DocumentParseError } from "../errors"
import { decodeUtf8 } from "../text"
import type { ParsedDocument, SourceBlock } from "../types"

const MAX_ROWS = 50_000
const MAX_COLUMNS = 1_000

export function parseCsvDocument(bytes: Uint8Array): ParsedDocument {
  const text = decodeUtf8(bytes)
  const blocks: SourceBlock[] = []
  const headers: string[] = []
  let hasHeaders = false
  let rowCount = 0
  let limitError: DocumentParseError | null = null

  const result = Papa.parse<string[]>(text, {
    skipEmptyLines: "greedy",
    step(results) {
      if (limitError) {
        return
      }
      const errors = results.errors.filter(
        (error) => error.code !== "UndetectableDelimiter",
      )
      if (errors.length > 0) {
        throw new DocumentParseError("DOCUMENT_CSV_INVALID")
      }

      const row = results.data
      if (!hasHeaders) {
        if (row.length > MAX_COLUMNS) {
          limitError = new DocumentParseError("DOCUMENT_STRUCTURE_TOO_LARGE")
          throw limitError
        }
        headers.push(
          ...row.map((header, index) =>
            header.trim() ? header.trim() : `column_${index + 1}`,
          ),
        )
        hasHeaders = true
        return
      }

      rowCount += 1
      if (rowCount > MAX_ROWS || row.length > MAX_COLUMNS) {
        limitError = new DocumentParseError("DOCUMENT_STRUCTURE_TOO_LARGE")
        throw limitError
      }

      blocks.push({
        text: headers
          .map((header, columnIndex) => `${header}: ${row[columnIndex] ?? ""}`)
          .join("\n"),
        kind: "row",
        source: `csv:row:${rowCount + 1}`,
        metadata: {
          row: rowCount + 1,
          headers,
          values: row,
        },
      })
    },
  })

  if (limitError) {
    throw limitError
  }
  const errors = result.errors.filter(
    (error) => error.code !== "UndetectableDelimiter",
  )
  if (errors.length > 0 || !hasHeaders) {
    throw new DocumentParseError("DOCUMENT_CSV_INVALID")
  }

  return {
    rawText: text,
    blocks,
    metadata: {
      format: "csv",
      rowCount,
      columnCount: headers.length,
      headers,
      delimiter: result.meta.delimiter,
    },
  }
}
