import type { DocumentExtension } from "../../file-validation"
import { DocumentParseError } from "../errors"
import { parseCsvDocument } from "./csv"
import { parseDocxDocument } from "./docx"
import { parseHtmlDocument } from "./html"
import { parseJsonDocument } from "./json"
import { parsePdfDocument } from "./pdf"
import { parseMarkdownDocument, parseTextDocument } from "./text"
import { parseXmlDocument } from "./xml"
import type { DocumentParser, ParsedDocument } from "../types"

const parsers: Record<DocumentExtension, DocumentParser> = {
  pdf: parsePdfDocument,
  docx: parseDocxDocument,
  txt: parseTextDocument,
  md: parseMarkdownDocument,
  html: (bytes) =>
    Promise.resolve(parseHtmlDocument(new TextDecoder().decode(bytes))),
  csv: (bytes) => Promise.resolve(parseCsvDocument(bytes)),
  json: (bytes) => Promise.resolve(parseJsonDocument(bytes)),
  xml: (bytes) => Promise.resolve(parseXmlDocument(bytes)),
}

export function getDocumentParser(extension: DocumentExtension) {
  return parsers[extension]
}

export async function parseDocument(
  extension: DocumentExtension,
  bytes: Uint8Array,
): Promise<ParsedDocument> {
  const parser = getDocumentParser(extension)
  if (!parser) {
    throw new DocumentParseError("DOCUMENT_EXTENSION_NOT_ALLOWED")
  }

  try {
    return await parser(bytes)
  } catch (error) {
    if (error instanceof DocumentParseError) {
      throw error
    }
    throw new DocumentParseError("DOCUMENT_PARSE_FAILED")
  }
}
