import { cleanInlineText, decodeUtf8, splitParagraphs } from "../text"
import type { ParsedDocument, SourceBlock } from "../types"

function parsePlainText(text: string, format: "txt" | "md"): ParsedDocument {
  const blocks: SourceBlock[] = []
  let paragraph: string[] = []
  let paragraphStart = 1
  let currentHeading: string | undefined
  let currentHeadingLevel: number | undefined
  let inFence = false
  let fenceLines: string[] = []
  let fenceStart = 1
  let fenceLanguage = ""

  function flushParagraph(endLine: number) {
    if (paragraph.length === 0) {
      return
    }

    const value = paragraph.join("\n").trim()
    if (value) {
      blocks.push({
        text: value,
        kind: "paragraph",
        heading: currentHeading,
        headingLevel: currentHeadingLevel,
        source: `${format}:lines:${paragraphStart}-${endLine}`,
      })
    }
    paragraph = []
  }

  const lines = text.split(/\r?\n/)
  for (const [index, line] of lines.entries()) {
    const lineNumber = index + 1
    const fenceMatch = /^\s*(```|~~~)\s*([\w+-]*)\s*$/.exec(line)

    if (format === "md" && fenceMatch) {
      if (!inFence) {
        flushParagraph(lineNumber - 1)
        inFence = true
        fenceLines = []
        fenceStart = lineNumber
        fenceLanguage = fenceMatch[2] ?? ""
      } else {
        blocks.push({
          text: fenceLines.join("\n"),
          kind: "text",
          heading: currentHeading,
          headingLevel: currentHeadingLevel,
          source: `md:fence:${fenceStart}-${lineNumber}`,
          metadata: { language: fenceLanguage || null, preformatted: true },
        })
        inFence = false
      }
      continue
    }

    if (inFence) {
      fenceLines.push(line)
      continue
    }

    const headingMatch = format === "md" ? /^(#{1,6})\s+(.+)$/.exec(line) : null
    if (headingMatch) {
      flushParagraph(lineNumber - 1)
      currentHeading = cleanInlineText(headingMatch[2])
      currentHeadingLevel = headingMatch[1].length
      blocks.push({
        text: currentHeading,
        kind: "heading",
        heading: currentHeading,
        headingLevel: currentHeadingLevel,
        source: `md:heading:${lineNumber}`,
      })
      continue
    }

    if (!line.trim()) {
      flushParagraph(lineNumber - 1)
      continue
    }

    if (paragraph.length === 0) {
      paragraphStart = lineNumber
    }
    paragraph.push(line)
  }

  if (inFence && fenceLines.length > 0) {
    blocks.push({
      text: fenceLines.join("\n"),
      kind: "text",
      heading: currentHeading,
      headingLevel: currentHeadingLevel,
      source: `md:fence:${fenceStart}-${lines.length}`,
      metadata: { language: fenceLanguage || null, preformatted: true },
    })
  }
  flushParagraph(lines.length)

  if (blocks.length === 0) {
    for (const [index, value] of splitParagraphs(text).entries()) {
      blocks.push({
        text: value,
        kind: "paragraph",
        source: `${format}:paragraph:${index + 1}`,
      })
    }
  }

  return {
    rawText: text,
    blocks,
    metadata: {
      format,
      lineCount: lines.length,
      blockCount: blocks.length,
    },
  }
}

export function parseTextDocument(bytes: Uint8Array) {
  return Promise.resolve(parsePlainText(decodeUtf8(bytes), "txt"))
}

export function parseMarkdownDocument(bytes: Uint8Array) {
  return Promise.resolve(parsePlainText(decodeUtf8(bytes), "md"))
}
