import { XMLParser, XMLValidator } from "fast-xml-parser"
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

function flattenXml(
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
      flattenXml(item, `${path}[${index}]`, depth + 1, blocks)
    })
    return
  }

  if (isRecord(value)) {
    for (const [key, item] of Object.entries(value)) {
      flattenXml(item, path === "$" ? key : `${path}.${key}`, depth + 1, blocks)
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

export function parseXmlDocument(bytes: Uint8Array): ParsedDocument {
  const text = decodeUtf8(bytes)
  const validation = XMLValidator.validate(text, {
    allowBooleanAttributes: true,
  })

  if (validation !== true) {
    throw new DocumentParseError("DOCUMENT_XML_INVALID")
  }

  const parser = new XMLParser({
    ignoreAttributes: false,
    attributeNamePrefix: "@_",
    removeNSPrefix: true,
    parseTagValue: false,
    trimValues: true,
    processEntities: {
      enabled: true,
      maxEntityCount: 100,
      maxExpandedLength: 100_000,
    },
  })
  const value = parser.parse(text) as unknown
  const blocks: SourceBlock[] = []
  flattenXml(value, "$", 0, blocks)

  return {
    rawText: text,
    blocks,
    metadata: {
      format: "xml",
      rootElement: isRecord(value) ? (Object.keys(value)[0] ?? null) : null,
      fieldCount: blocks.length,
    },
  }
}
