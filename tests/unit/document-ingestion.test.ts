import { createHash } from "node:crypto"
import { describe, expect, it } from "vitest"
import { chunkDocument } from "@/modules/documents/ingestion/chunkers"
import { resolveChunkingOptions } from "@/modules/documents/ingestion/chunkers/shared"
import {
  normalizationMetadata,
  normalizeUnicodeText,
} from "@/modules/documents/ingestion/normalize"
import { parseDocument } from "@/modules/documents/ingestion/parsers/registry"
import {
  ingestionMetadata,
  prepareIngestion,
} from "@/modules/documents/ingestion/pipeline"
import { estimateTokenCount } from "@/modules/documents/ingestion/token"
import type {
  ChunkStrategy,
  ParsedDocument,
  SourceBlock,
} from "@/modules/documents/ingestion/types"

const encoder = new TextEncoder()
const pdfFixture = Buffer.from(
  "JVBERi0xLjQKMSAwIG9iago8PCAvVHlwZSAvQ2F0YWxvZyAvUGFnZXMgMiAwIFIgPj4KZW5kb2JqCjIgMCBvYmoKPDwgL1R5cGUgL1BhZ2VzIC9LaWRzIFszIDAgUl0gL0NvdW50IDEgPj4KZW5kb2JqCjMgMCBvYmoKPDwgL1R5cGUgL1BhZ2UgL1BhcmVudCAyIDAgUiAvTWVkaWFCb3ggWzAgMCA2MTIgNzkyXSAvUmVzb3VyY2VzIDw8IC9Gb250IDw8IC9GMSA0IDAgUiA+PiA+PiAvQ29udGVudHMgNSAwIFIgPj4KZW5kb2JqCjQgMCBvYmoKPDwgL1R5cGUgL0ZvbnQgL1N1YnR5cGUgL1R5cGUxIC9CYXNlRm9udCAvSGVsdmV0aWNhID4+CmVuZG9iago1IDAgb2JqCjw8IC9MZW5ndGggNTUgPj4Kc3RyZWFtCkJUIC9GMSAxMiBUZiA3MiA3MjAgVGQgKFBERiBzYW1wbGUgdGV4dCkgVGogRVQKZW5kc3RyZWFtCmVuZG9iagp4cmVmCjAgNgowMDAwMDAwMDAwIDY1NTM1IGYgCjAwMDAwMDAwMDkgMDAwMDAgbiAKMDAwMDAwMDA1OCAwMDAwMCBuIAowMDAwMDAwMTE1IDAwMDAwIG4gCjAwMDAwMDAyNDEgMDAwMDAgbiAKMDAwMDAwMDMxMSAwMDAwMCBuIAp0cmFpbGVyCjw8IC9TaXplIDYgL1Jvb3QgMSAwIFIgPj4Kc3RhcnR4cmVmCjQwNwolJUVPRgo=",
  "base64",
)
const docxFixture = Buffer.from(
  "UEsDBBQAAAAIAGswfl3MVIwQ4AAAAJwBAAATAAAAW0NvbnRlbnRfVHlwZXNdLnhtbH2Qy07DMBBFf8XyFsUTukAIJekCyhJYlA+w7Eli4Zc8bil/z6QtXaDC0r6PM7rd+hC82GMhl2Ivb1UrBUaTrItTL9+3z829XA/d9isjCbZG6uVca34AIDNj0KRSxsjKmErQlZ9lgqzNh54QVm17BybFirE2demQQ/eEo975KjYH/j5hC3qS4vFkXFi91Dl7Z3RlHfbR/qI0Z4Li5NFDs8t0wwYJVwmL8jfgnHvlHYqzKN50qS86sAs+U7Fgk9kFTqr/a67cmcbRGbzkl7ZckkEiHjh4dVGCdvHnfjjOPXwDUEsDBBQAAAAIAGswfl02V97cogAAABgBAAALAAAAX3JlbHMvLnJlbHONzzsOwjAMBuCrRN6pCwNCqGkXhNQVlQNEiZtGNA8l4XV7MjBQxMBo+/dnuekedmY3isl4x2Fd1cDISa+M0xzOw3G1g65tTjSLXBJpMiGxsuIShynnsEdMciIrUuUDuTIZfbQilzJqDEJehCbc1PUW46cBS5P1ikPs1RrY8Az0j+3H0Ug6eHm15PKPE1+JIouoKXO4+6hQvdtVYQHbBhcvti9QSwMEFAAAAAgAazB+XTp7D5OkAAAA2QAAABEAAAB3b3JkL2RvY3VtZW50LnhtbEWOMQ7CMAxFrxJlpykMCFVNGUCsLCCxhsS0lRo7igNtb09TBpb3ZVv/yfVx8oP4QOSeUMttUUoBaMn12Gp5v102Byk4GXRmIAQtZ2B5bOqxcmTfHjCJRYBcjVp2KYVKKbYdeMMFBcDl9qLoTVrG2KqRoguRLDAvfj+oXVnulTc9yqx8kptzhoyYkZrz9fQQbHwYQCSYUq3yNjOuDCt/TfX/qvkCUEsBAhQDFAAAAAgAazB+XcxUjBDgAAAAnAEAABMAAAAAAAAAAAAAAIABAAAAAFtDb250ZW50X1R5cGVzXS54bWxQSwECFAMUAAAACABrMH5dNlfe3KIAAAAYAQAACwAAAAAAAAAAAAAAgAERAQAAX3JlbHMvLnJlbHNQSwECFAMUAAAACABrMH5dOnsPk6QAAADZAAAAEQAAAAAAAAAAAAAAgAHcAQAAd29yZC9kb2N1bWVudC54bWxQSwUGAAAAAAMAAwC5AAAArwIAAAAA",
  "base64",
)

function bytes(value: string) {
  return encoder.encode(value)
}

function parsed(blocks: SourceBlock[]): ParsedDocument {
  return {
    rawText: blocks.map((block) => block.text).join("\n\n"),
    blocks,
    metadata: {},
  }
}

describe("Persian text normalization", () => {
  it("normalizes characters and whitespace without changing the raw source", () => {
    const raw = "\uFEFFكتاب   علي\u200cو ۱۲٣\u00a0\tقديمي\r\n\u200Fمتن\u200e"
    const normalized = normalizeUnicodeText(raw)

    expect(normalized).toBe("کتاب علی\u200cو 123 قدیمی\nمتن")
    expect(raw).toContain("كتاب")
    expect(normalizationMetadata()).toMatchObject({
      unicode: "NFC",
      digits: "ascii",
      rawTextPreserved: true,
    })
  })

  it("preserves indentation and repeated spaces in preformatted text", () => {
    const raw = "\uFEFFif (value) {\r\n\tمتن  ۱۲\r\n}\r\n"

    expect(normalizeUnicodeText(raw, { preserveWhitespace: true })).toBe(
      "if (value) {\n\tمتن  12\n}",
    )
  })

  it("estimates tokens deterministically for Persian and empty text", () => {
    expect(estimateTokenCount("")).toBe(0)
    expect(estimateTokenCount("سلام دنیا")).toBeGreaterThan(0)
    expect(estimateTokenCount("سلام دنیا")).toBe(
      estimateTokenCount("سلام دنیا"),
    )
  })
})

describe("document parsers", () => {
  it("preserves raw Markdown and extracts headings, paragraphs, and fences", async () => {
    const markdown =
      "# عنوان اصلی\n\nاین یک بند آزمایشی است.\n\n```ts\nconst value = 1\n```"
    const result = await parseDocument("md", bytes(markdown))

    expect(result.rawText).toBe(markdown)
    expect(result.blocks).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          kind: "heading",
          heading: "عنوان اصلی",
          headingLevel: 1,
          source: "md:heading:1",
        }),
        expect.objectContaining({ kind: "paragraph", heading: "عنوان اصلی" }),
        expect.objectContaining({
          kind: "text",
          source: "md:fence:5-7",
          metadata: { language: "ts", preformatted: true },
        }),
      ]),
    )
  })

  it("removes active HTML content and keeps headings and table rows", async () => {
    const result = await parseDocument(
      "html",
      bytes(
        '<html><head><title>گزارش</title><script>alert("x")</script></head><body><h1>بخش اول</h1><p>متن واقعی</p><table><tr><th>نام</th><th>مقدار</th></tr></table></body></html>',
      ),
    )

    expect(result.metadata.title).toBe("گزارش")
    expect(result.rawText).not.toContain("alert")
    expect(result.blocks).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ kind: "heading", text: "بخش اول" }),
        expect.objectContaining({ kind: "paragraph", text: "متن واقعی" }),
        expect.objectContaining({ kind: "row", text: "نام\tمقدار" }),
      ]),
    )
  })

  it("keeps ordinary HTML body text in document order", async () => {
    const result = await parseDocument(
      "html",
      bytes(
        "<html><body>متن آغازین<h1>بخش اول</h1>متن میانی<p>پاراگراف پایانی</p>متن پایانی</body></html>",
      ),
    )

    expect(result.blocks.map((block) => block.text)).toEqual([
      "متن آغازین",
      "بخش اول",
      "متن میانی",
      "پاراگراف پایانی",
      "متن پایانی",
    ])
  })

  it("parses CSV rows with stable source metadata", async () => {
    const result = await parseDocument("csv", bytes("name,value\nالف,۱\nب,۲"))

    expect(result.metadata).toMatchObject({ rowCount: 2, columnCount: 2 })
    expect(result.blocks[1]).toMatchObject({
      kind: "row",
      source: "csv:row:3",
      text: "name: ب\nvalue: ۲",
      metadata: { row: 3, values: ["ب", "۲"] },
    })
  })

  it("rejects CSV input beyond row and column limits", async () => {
    const tooManyRows = `name\n${Array.from(
      { length: 50_001 },
      (_value, index) => `row-${index + 1}`,
    ).join("\n")}`
    const tooManyColumns = Array.from(
      { length: 1_001 },
      (_value, index) => `column-${index + 1}`,
    ).join(",")

    await expect(
      parseDocument("csv", bytes(tooManyRows)),
    ).rejects.toMatchObject({ code: "DOCUMENT_STRUCTURE_TOO_LARGE" })
    await expect(
      parseDocument("csv", bytes(tooManyColumns)),
    ).rejects.toMatchObject({ code: "DOCUMENT_STRUCTURE_TOO_LARGE" })
  })

  it("flattens JSON paths and rejects malformed input", async () => {
    const result = await parseDocument(
      "json",
      bytes('{"users":[{"name":"سارا"}],"active":true}'),
    )

    expect(result.blocks).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ source: "$.users[0].name", kind: "field" }),
        expect.objectContaining({ source: "$.active", kind: "field" }),
      ]),
    )
    await expect(
      parseDocument("json", bytes("{invalid")),
    ).rejects.toMatchObject({ code: "DOCUMENT_JSON_INVALID" })
  })

  it("validates XML before flattening elements", async () => {
    const result = await parseDocument(
      "xml",
      bytes("<root><user><name>سارا</name></user></root>"),
    )

    expect(result.blocks).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ source: "root.user.name", kind: "field" }),
      ]),
    )
    await expect(parseDocument("xml", bytes("<root>"))).rejects.toMatchObject({
      code: "DOCUMENT_XML_INVALID",
    })
  })

  it("extracts PDF page text and metadata", async () => {
    const result = await parseDocument("pdf", pdfFixture)

    expect(result.metadata).toMatchObject({ format: "pdf", pageCount: 1 })
    expect(result.rawText).toContain("PDF sample text")
    expect(result.blocks[0]).toMatchObject({
      kind: "page",
      page: 1,
      source: "pdf:page:1",
    })
  })

  it("rejects DOCX archives with an excessive expanded size", async () => {
    const archive = Buffer.from(docxFixture)
    const directoryOffset = archive.indexOf(
      Buffer.from([0x50, 0x4b, 0x01, 0x02]),
    )
    expect(directoryOffset).toBeGreaterThanOrEqual(0)
    archive.writeUInt32LE(101 * 1024 * 1024, directoryOffset + 24)

    await expect(parseDocument("docx", archive)).rejects.toMatchObject({
      code: "DOCUMENT_STRUCTURE_TOO_LARGE",
    })
  })

  it("converts DOCX paragraphs through the HTML parser", async () => {
    const result = await parseDocument("docx", docxFixture)

    expect(result.metadata).toMatchObject({ format: "docx" })
    expect(result.rawText).toContain("DOCX sample text")
    expect(result.blocks[0]).toMatchObject({ kind: "paragraph" })
  })
})

describe("chunking strategies", () => {
  const longText = Array.from(
    { length: 40 },
    (_, index) => `بند ${index + 1}`,
  ).join(" ")

  it.each<ChunkStrategy>(["fixed", "recursive", "paragraph", "heading-aware"])(
    "keeps %s chunks within the configured character limit",
    (strategy) => {
      const options = resolveChunkingOptions(strategy, {
        maxChars: 240,
        overlapChars: 40,
        minChars: 5,
      })
      const chunks = chunkDocument(
        parsed([{ text: longText, kind: "paragraph" }]),
        options,
      )

      expect(chunks.length).toBeGreaterThan(1)
      for (const chunk of chunks) {
        expect(chunk.content.length).toBeLessThanOrEqual(options.maxChars)
        expect(chunk.tokenCount).toBeGreaterThan(0)
        expect(chunk.contentHash).toHaveLength(64)
      }
      expect(chunks.map((chunk) => chunk.metadata.chunkIndex)).toEqual(
        chunks.map((_chunk, index) => index),
      )
    },
  )

  it("preserves heading and source metadata in heading-aware chunks", () => {
    const document = parsed([
      {
        text: "معرفی",
        kind: "heading",
        heading: "معرفی",
        headingLevel: 1,
        source: "md:heading:1",
      },
      {
        text: "این بند اول دربارهٔ موضوع اصلی محصول است.",
        kind: "paragraph",
        heading: "معرفی",
        source: "md:lines:2-3",
      },
      {
        text: "روش کار",
        kind: "heading",
        heading: "روش کار",
        headingLevel: 1,
        source: "md:heading:4",
      },
      {
        text: "این بند دوم مراحل پردازش سند را توضیح می‌دهد.",
        kind: "paragraph",
        heading: "روش کار",
        source: "md:lines:5-6",
      },
    ])
    const chunks = chunkDocument(
      document,
      resolveChunkingOptions("heading-aware", { minChars: 5 }),
    )

    expect(chunks).toHaveLength(2)
    expect(chunks[0].metadata).toMatchObject({
      heading: "معرفی",
      headingLevel: 1,
      source: "md:heading:1",
      strategy: "heading-aware",
    })
    expect(chunks[1].metadata).toMatchObject({ heading: "روش کار" })
  })

  it("uses recursive fallback when no headings exist", () => {
    const document = parsed([{ text: longText, kind: "paragraph" }])
    const options = resolveChunkingOptions("heading-aware", {
      maxChars: 240,
      overlapChars: 30,
      minChars: 5,
    })
    const chunks = chunkDocument(document, options)

    expect(chunks.length).toBeGreaterThan(1)
    expect(chunks.every((chunk) => chunk.content.length <= 240)).toBe(true)
  })

  it("retains short non-empty chunks and rejects empty documents", () => {
    const chunks = chunkDocument(
      parsed([{ text: "کوتاه", kind: "paragraph" }]),
      resolveChunkingOptions("recursive"),
    )

    expect(chunks).toHaveLength(1)
    expect(chunks[0].content).toBe("کوتاه")
    expect(() =>
      chunkDocument(
        parsed([{ text: " \n\t ", kind: "paragraph" }]),
        resolveChunkingOptions("recursive"),
      ),
    ).toThrow(expect.objectContaining({ code: "DOCUMENT_NO_TEXT" }))
  })

  it("keeps heading-aware preambles and short sections", () => {
    const document = parsed([
      {
        text: "این مقدمه پیش از اولین عنوان قرار دارد و باید به‌عنوان قطعهٔ مستقل حفظ شود.",
        kind: "paragraph",
        source: "md:lines:1-2",
      },
      {
        text: "عنوان",
        kind: "heading",
        heading: "عنوان",
        headingLevel: 1,
        source: "md:heading:3",
      },
      {
        text: "کوتاه",
        kind: "paragraph",
        heading: "عنوان",
        headingLevel: 1,
        source: "md:line:4",
      },
    ])
    const chunks = chunkDocument(
      document,
      resolveChunkingOptions("heading-aware"),
    )

    expect(chunks).toHaveLength(2)
    expect(chunks[0].content).toContain("این مقدمه")
    expect(chunks[1].content).toContain("عنوان")
    expect(chunks[1].content).toContain("کوتاه")
  })

  it("splits long unbroken text without overflowing the call stack", () => {
    const chunks = chunkDocument(
      parsed([{ text: "x".repeat(200_000), kind: "paragraph" }]),
      resolveChunkingOptions("recursive", {
        maxChars: 500,
        overlapChars: 50,
        minChars: 1,
      }),
    )

    expect(chunks.length).toBeGreaterThan(100)
    expect(chunks.every((chunk) => chunk.content.length <= 500)).toBe(true)
  })

  it("preserves internal whitespace in preformatted chunks", () => {
    const chunks = chunkDocument(
      parsed([
        {
          text: "if (value) {\n    متن  ۱۲\n}",
          kind: "text",
          metadata: { preformatted: true },
        },
      ]),
      resolveChunkingOptions("fixed", {
        maxChars: 200,
        overlapChars: 0,
        minChars: 1,
      }),
    )

    expect(chunks).toHaveLength(1)
    expect(chunks[0].content).toContain("    متن  12")
  })

  it("creates deterministic hashes and pipeline metadata", async () => {
    const content =
      "# گزارش\n\nاین محتوای آزمایشی برای بررسی فرایند قطعه‌بندی اسناد است."
    const first = await prepareIngestion("md", bytes(content), "heading-aware")
    const second = await prepareIngestion("md", bytes(content), "heading-aware")

    expect(first.chunks).toEqual(second.chunks)
    expect(first.rawTextHash).toBe(
      createHash("sha256").update(content).digest("hex"),
    )
    expect(ingestionMetadata(first)).toMatchObject({
      format: "md",
      normalization: { rawTextPreserved: true },
      rawTextHash: first.rawTextHash,
      normalizedTextHash: first.normalizedTextHash,
    })
  })
})
