import { describe, expect, it } from "vitest"
import {
  DOCUMENT_EXTENSIONS,
  DocumentValidationError,
  getDocumentAcceptAttribute,
  MAX_DOCUMENT_BYTES,
  resolveDocumentMetadata,
  validateDocumentBytes,
  validateDocumentSignature,
  type DocumentExtension,
} from "@/modules/documents/file-validation"

const encoder = new TextEncoder()

function bytes(value: string) {
  return encoder.encode(value)
}

function expectCode(action: () => unknown, code: string) {
  try {
    action()
    throw new Error("Expected document validation to fail")
  } catch (error) {
    expect(error).toBeInstanceOf(DocumentValidationError)
    expect(error).toMatchObject({ code })
  }
}

describe("document metadata validation", () => {
  it("normalizes names and canonicalizes allowed MIME types", () => {
    expect(
      resolveDocumentMetadata({
        originalName: "  گزارش/نهایی.txt  ",
        fileSize: 12,
        mimeType: "Text/Plain; charset=utf-8",
      }),
    ).toEqual({
      originalName: "گزارش_نهایی.txt",
      extension: "txt",
      mimeType: "text/plain",
      fileSize: 12,
    })

    expect(
      resolveDocumentMetadata({
        originalName: "notes.md",
        fileSize: 4,
        mimeType: "application/octet-stream",
      }).mimeType,
    ).toBe("text/markdown")
  })

  it("rejects unsafe names, extensions, MIME types, and sizes", () => {
    expectCode(
      () =>
        resolveDocumentMetadata({
          originalName: "   ",
          fileSize: 10,
        }),
      "DOCUMENT_INVALID_NAME",
    )
    expectCode(
      () =>
        resolveDocumentMetadata({
          originalName: "program.exe",
          fileSize: 10,
        }),
      "DOCUMENT_EXTENSION_NOT_ALLOWED",
    )
    expectCode(
      () =>
        resolveDocumentMetadata({
          originalName: "file.pdf",
          fileSize: 10,
          mimeType: "text/plain",
        }),
      "DOCUMENT_MIME_NOT_ALLOWED",
    )
    expectCode(
      () =>
        resolveDocumentMetadata({
          originalName: "empty.txt",
          fileSize: 0,
        }),
      "DOCUMENT_SIZE_NOT_ALLOWED",
    )
    expectCode(
      () =>
        resolveDocumentMetadata({
          originalName: "large.txt",
          fileSize: MAX_DOCUMENT_BYTES + 1,
        }),
      "DOCUMENT_SIZE_NOT_ALLOWED",
    )
  })

  it("exposes the complete allowlist to the file picker", () => {
    expect(getDocumentAcceptAttribute()).toBe(
      DOCUMENT_EXTENSIONS.map((extension) => `.${extension}`).join(","),
    )
  })
})

describe("document signature validation", () => {
  it.each<[DocumentExtension, Uint8Array]>([
    ["pdf", bytes("%PDF-1.7\n")],
    [
      "docx",
      new Uint8Array([
        0x50,
        0x4b,
        0x03,
        0x04,
        ...bytes("[Content_Types].xmlword/document.xml"),
      ]),
    ],
    ["txt", bytes("متن آزمایشی")],
    ["md", bytes("# عنوان")],
    ["csv", bytes("name,value\nالف,۱")],
    ["json", bytes('{"valid":true}')],
    ["xml", bytes('<?xml version="1.0"?><root />')],
    ["html", bytes("<!doctype html><html></html>")],
  ])("accepts a valid %s document", (extension, content) => {
    expect(() => validateDocumentSignature(extension, content)).not.toThrow()
    expect(() => validateDocumentBytes(extension, content)).not.toThrow()
  })

  it.each<[DocumentExtension, Uint8Array]>([
    ["pdf", bytes("not a pdf")],
    ["docx", new Uint8Array([0x50, 0x4b, 0x03, 0x04])],
    ["txt", new Uint8Array([0xff, 0xfe])],
    ["md", new Uint8Array([0x61, 0x00, 0x62])],
    ["csv", new Uint8Array([0x00])],
    ["json", bytes("{invalid")],
    ["xml", bytes("not xml")],
    ["html", bytes("<body>missing html root</body>")],
  ])("rejects an invalid %s document", (extension, content) => {
    expectCode(
      () => validateDocumentSignature(extension, content),
      "DOCUMENT_SIGNATURE_INVALID",
    )
  })

  it("finds DOCX package markers beyond the ZIP header", () => {
    const content = new Uint8Array(9000)
    content.set([0x50, 0x4b, 0x03, 0x04], 0)
    content.set(bytes("[Content_Types].xmlword/document.xml"), 8200)

    expect(() => validateDocumentSignature("docx", content)).not.toThrow()
  })

  it("rejects empty and oversized byte arrays", () => {
    expectCode(
      () => validateDocumentBytes("txt", new Uint8Array()),
      "DOCUMENT_SIZE_NOT_ALLOWED",
    )
    expectCode(
      () =>
        validateDocumentBytes("txt", new Uint8Array(MAX_DOCUMENT_BYTES + 1)),
      "DOCUMENT_SIZE_NOT_ALLOWED",
    )
  })
})
