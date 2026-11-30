import { DocumentParseError } from "./errors"

const utf8Decoder = new TextDecoder("utf-8", { fatal: true })

export function decodeUtf8(bytes: Uint8Array) {
  try {
    return utf8Decoder.decode(bytes)
  } catch {
    throw new DocumentParseError("DOCUMENT_TEXT_INVALID_ENCODING")
  }
}

export function cleanInlineText(value: string) {
  return value.replace(/\s+/g, " ").trim()
}

export function splitParagraphs(value: string) {
  return value
    .split(/\r?\n[ \t]*\r?\n+/)
    .map((part) => part.trim())
    .filter(Boolean)
}

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value)
}
