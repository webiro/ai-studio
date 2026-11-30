import { DocumentParseError } from "../errors"
import { splitParagraphs } from "../text"
import type { ParsedDocument, SourceBlock } from "../types"

const MAX_PAGES = 500

export async function parsePdfDocument(
  bytes: Uint8Array,
): Promise<ParsedDocument> {
  const { extractText, getDocumentProxy, getMeta } = await import("unpdf")
  const pdf = await getDocumentProxy(bytes, {
    maxImageSize: 16_777_216,
  })

  try {
    if (pdf.numPages > MAX_PAGES) {
      throw new DocumentParseError("DOCUMENT_PAGE_LIMIT_EXCEEDED")
    }

    const [{ text }, meta] = await Promise.all([
      extractText(pdf, { mergePages: false }),
      getMeta(pdf).catch(() => null),
    ])
    const blocks: SourceBlock[] = []
    const emptyPages: number[] = []

    text.forEach((pageText, index) => {
      const pageNumber = index + 1
      const paragraphs = splitParagraphs(pageText)
      if (paragraphs.length === 0) {
        emptyPages.push(pageNumber)
      }
      for (const paragraph of paragraphs) {
        blocks.push({
          text: paragraph,
          kind: "page",
          page: pageNumber,
          source: `pdf:page:${pageNumber}`,
        })
      }
    })

    const info = meta?.info
    return {
      rawText: text.join("\n\n"),
      blocks,
      metadata: {
        format: "pdf",
        pageCount: text.length,
        emptyPages,
        needsOcr: emptyPages.length > 0,
        title: typeof info?.Title === "string" ? info.Title : null,
        author: typeof info?.Author === "string" ? info.Author : null,
        subject: typeof info?.Subject === "string" ? info.Subject : null,
        keywords: typeof info?.Keywords === "string" ? info.Keywords : null,
      },
    }
  } finally {
    await pdf.cleanup()
  }
}
