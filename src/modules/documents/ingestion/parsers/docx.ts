import mammoth from "mammoth"
import { DocumentParseError } from "../errors"
import { parseHtmlDocument } from "./html"
import type { ParsedDocument } from "../types"

const MAX_ARCHIVE_ENTRIES = 10_000
const MAX_EXPANDED_ARCHIVE_BYTES = 100 * 1024 * 1024
const MAX_HTML_CHARACTERS = 40_000_000
const MAX_TEXT_CHARACTERS = 20_000_000

function assertDocxArchiveLimits(buffer: Buffer) {
  const view = new DataView(buffer.buffer, buffer.byteOffset, buffer.byteLength)
  const minimumEnd = Math.max(0, buffer.length - 65_557)
  let endOffset = -1

  for (let offset = buffer.length - 22; offset >= minimumEnd; offset -= 1) {
    if (
      view.getUint32(offset, true) === 0x06054b50 &&
      offset + 22 + view.getUint16(offset + 20, true) === buffer.length
    ) {
      endOffset = offset
      break
    }
  }

  if (endOffset < 0) {
    throw new DocumentParseError("DOCUMENT_PARSE_FAILED")
  }

  const entryCount = view.getUint16(endOffset + 10, true)
  const directoryOffset = view.getUint32(endOffset + 16, true)
  if (
    entryCount === 0xffff ||
    entryCount === 0 ||
    entryCount > MAX_ARCHIVE_ENTRIES ||
    directoryOffset === 0xffffffff ||
    directoryOffset >= buffer.length
  ) {
    throw new DocumentParseError("DOCUMENT_STRUCTURE_TOO_LARGE")
  }

  let offset = directoryOffset
  let expandedBytes = 0
  for (let index = 0; index < entryCount; index += 1) {
    if (
      offset + 46 > buffer.length ||
      view.getUint32(offset, true) !== 0x02014b50
    ) {
      throw new DocumentParseError("DOCUMENT_PARSE_FAILED")
    }

    const compressedSize = view.getUint32(offset + 20, true)
    const uncompressedSize = view.getUint32(offset + 24, true)
    const nameLength = view.getUint16(offset + 28, true)
    const extraLength = view.getUint16(offset + 30, true)
    const commentLength = view.getUint16(offset + 32, true)
    if (compressedSize === 0xffffffff || uncompressedSize === 0xffffffff) {
      throw new DocumentParseError("DOCUMENT_STRUCTURE_TOO_LARGE")
    }

    expandedBytes += uncompressedSize
    if (expandedBytes > MAX_EXPANDED_ARCHIVE_BYTES) {
      throw new DocumentParseError("DOCUMENT_STRUCTURE_TOO_LARGE")
    }

    offset += 46 + nameLength + extraLength + commentLength
  }
}

export async function parseDocxDocument(
  bytes: Uint8Array,
): Promise<ParsedDocument> {
  const buffer = Buffer.from(bytes)
  assertDocxArchiveLimits(buffer)
  const result = await mammoth.convertToHtml({ buffer })
  if (result.value.length > MAX_HTML_CHARACTERS) {
    throw new DocumentParseError("DOCUMENT_STRUCTURE_TOO_LARGE")
  }

  const parsed = parseHtmlDocument(result.value)
  if (parsed.rawText.length > MAX_TEXT_CHARACTERS) {
    throw new DocumentParseError("DOCUMENT_STRUCTURE_TOO_LARGE")
  }

  return {
    ...parsed,
    metadata: {
      ...parsed.metadata,
      format: "docx",
      conversionMessages: result.messages.length,
    },
  }
}
