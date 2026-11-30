import { DocumentParseError } from "../errors"
import { decodeUtf8, isRecord } from "../text"
import type { ParsedDocument, SourceBlock } from "../types"

const MAX_DEPTH = 64
const MAX_BLOCKS = 50_000

function scalarText(value: unknown) {
  if (typeof value === "string") {
    return value
  }
  if (value === null) {
    return "null"
  }
  return JSON.stringify(value) ?? String(value)
}

function flattenJson(
  value: unknown,
  path: string,
  depth: number,
  blocks: SourceBlock[],
) {
  if (depth > MAX_DEPTH) {
    throw new DocumentParseError("DOCUMENT_STRUCTURE_TOO_DEEP")
  }
  if (blocks.length >= MAX_BLOCKS) {
    throw new DocumentParseError("DOCUMENT_STRUCTURE_TOO_LARGE")
  }

  if (Array.isArray(value)) {
    value.forEach((item, index) => {
      flattenJson(item, `${path}[${index}]`, depth + 1, blocks)
    })
    return
  }

  if (isRecord(value)) {
    for (const [key, item] of Object.entries(value)) {
      flattenJson(
        item,
        path === "$" ? `$.${key}` : `${path}.${key}`,
        depth + 1,
        blocks,
      )
    }
    return
  }

  blocks.push({
    text: `${path}: ${scalarText(value)}`,
    kind: "field",
    source: path,
    metadata: { path, value },
  })
}

export function parseJsonDocument(bytes: Uint8Array): ParsedDocument {
  const text = decodeUtf8(bytes)
  let value: unknown

  try {
    value = JSON.parse(text) as unknown
  } catch {
    throw new DocumentParseError("DOCUMENT_JSON_INVALID")
  }

  const blocks: SourceBlock[] = []
  flattenJson(value, "$", 0, blocks)

  return {
    rawText: text,
    blocks,
    metadata: {
      format: "json",
      rootType: Array.isArray(value) ? "array" : typeof value,
      fieldCount: blocks.length,
      topLevelKeys: isRecord(value) ? Object.keys(value).slice(0, 100) : [],
    },
  }
}
