import { load } from "cheerio"
import { DocumentParseError } from "../errors"
import { cleanInlineText, splitParagraphs } from "../text"
import type { ParsedDocument, SourceBlock } from "../types"

const MAX_BLOCKS = 50_000
const MAX_TEXT_CHARACTERS = 20_000_000

type ExtractedBlock = {
  text: string
  kind: SourceBlock["kind"]
  source: string
  headingLevel?: number
  metadata?: Record<string, unknown>
}

export function parseHtmlDocument(html: string): ParsedDocument {
  const $ = load(html)
  $("script, style, noscript, template, svg").remove()

  const title = cleanInlineText($("title").first().text())
  const blocks: SourceBlock[] = []
  const selector = "h1,h2,h3,h4,h5,h6,p,pre,blockquote,li,tr"
  const extracted: ExtractedBlock[] = []
  let markerPrefix = "\uE000WEBIRO"

  while (html.includes(markerPrefix)) {
    markerPrefix += "\uE000"
  }

  $(selector)
    .filter((_index, element) => $(element).parents(selector).length === 0)
    .each((index, element) => {
      const tagName = $(element).prop("tagName")?.toLowerCase() ?? ""
      const headingMatch = /^h([1-6])$/.exec(tagName)
      const rawText = $(element).text()
      const text =
        tagName === "tr"
          ? $(element)
              .find("th,td")
              .map((_cellIndex, cell) => cleanInlineText($(cell).text()))
              .get()
              .join("\t")
          : tagName === "pre"
            ? rawText.replace(/^\n+|\n+$/g, "")
            : cleanInlineText(rawText)

      extracted.push({
        text,
        kind: headingMatch
          ? "heading"
          : tagName === "tr"
            ? "row"
            : tagName === "pre"
              ? "text"
              : "paragraph",
        source: `html:${tagName}:${index + 1}`,
        headingLevel: headingMatch ? Number(headingMatch[1]) : undefined,
        metadata: tagName === "pre" ? { preformatted: true } : undefined,
      })
      $(element).replaceWith(`${markerPrefix}${index}\uE001`)
    })

  const bodyText = $("body").text()
  if (bodyText.length > MAX_TEXT_CHARACTERS) {
    throw new DocumentParseError("DOCUMENT_STRUCTURE_TOO_LARGE")
  }

  const markerPattern = new RegExp(`${markerPrefix}(\\d+)\uE001`, "g")
  let currentHeading: string | undefined
  let currentHeadingLevel: number | undefined
  let blockIndex = 0
  let totalCharacters = 0

  function pushBlock(block: Omit<SourceBlock, "heading" | "headingLevel">) {
    blockIndex += 1
    totalCharacters += block.text.length
    if (blockIndex > MAX_BLOCKS || totalCharacters > MAX_TEXT_CHARACTERS) {
      throw new DocumentParseError("DOCUMENT_STRUCTURE_TOO_LARGE")
    }
    blocks.push({
      ...block,
      heading: currentHeading,
      headingLevel: currentHeadingLevel,
    })
  }

  function pushParagraphs(value: string) {
    for (const paragraph of splitParagraphs(value)) {
      const text = cleanInlineText(paragraph)
      if (text) {
        pushBlock({
          text,
          kind: "paragraph",
          source: `html:text:${blockIndex + 1}`,
        })
      }
    }
  }

  function pushExtracted(index: number) {
    const block = extracted[index]
    if (!block?.text) {
      return
    }

    if (block.kind === "heading") {
      currentHeading = block.text
      currentHeadingLevel = block.headingLevel
    }

    pushBlock({
      text: block.text,
      kind: block.kind,
      source: block.source,
      metadata: block.metadata,
    })
  }

  let cursor = 0
  for (const match of bodyText.matchAll(markerPattern)) {
    pushParagraphs(bodyText.slice(cursor, match.index))
    pushExtracted(Number(match[1]))
    cursor = match.index + match[0].length
  }
  pushParagraphs(bodyText.slice(cursor))

  return {
    rawText: blocks.map((block) => block.text).join("\n\n"),
    blocks,
    metadata: {
      title: title || null,
      blockCount: blocks.length,
    },
  }
}
