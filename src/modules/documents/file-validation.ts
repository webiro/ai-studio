export const MAX_DOCUMENT_BYTES = 25 * 1024 * 1024

export const DOCUMENT_EXTENSIONS = [
  "pdf",
  "docx",
  "txt",
  "md",
  "html",
  "csv",
  "json",
  "xml",
] as const

export type DocumentExtension = (typeof DOCUMENT_EXTENSIONS)[number]

type DocumentDefinition = {
  mimeTypes: readonly string[]
  canonicalMimeType: string
}

const definitions: Record<DocumentExtension, DocumentDefinition> = {
  pdf: {
    mimeTypes: ["application/pdf"],
    canonicalMimeType: "application/pdf",
  },
  docx: {
    mimeTypes: [
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    ],
    canonicalMimeType:
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  },
  txt: {
    mimeTypes: ["text/plain"],
    canonicalMimeType: "text/plain",
  },
  md: {
    mimeTypes: ["text/markdown", "text/plain"],
    canonicalMimeType: "text/markdown",
  },
  html: {
    mimeTypes: ["text/html"],
    canonicalMimeType: "text/html",
  },
  csv: {
    mimeTypes: ["text/csv", "application/csv", "text/plain"],
    canonicalMimeType: "text/csv",
  },
  json: {
    mimeTypes: ["application/json", "text/json"],
    canonicalMimeType: "application/json",
  },
  xml: {
    mimeTypes: ["application/xml", "text/xml"],
    canonicalMimeType: "application/xml",
  },
}

export class DocumentValidationError extends Error {
  constructor(readonly code: string) {
    super(code)
    this.name = "DocumentValidationError"
  }
}

function isDocumentExtension(value: string): value is DocumentExtension {
  return DOCUMENT_EXTENSIONS.includes(value as DocumentExtension)
}

function cleanOriginalName(value: string) {
  const name = value
    .replace(/[\\/]/g, "_")
    .replace(/[\u0000-\u001f\u007f]/g, "")
    .trim()

  if (!name || name.length > 255) {
    throw new DocumentValidationError("DOCUMENT_INVALID_NAME")
  }

  return name
}

export function resolveDocumentMetadata(input: {
  originalName: string
  fileSize: number
  mimeType?: string | null
}) {
  const originalName = cleanOriginalName(input.originalName)
  const extension = originalName.includes(".")
    ? (originalName.split(".").pop()?.toLowerCase() ?? "")
    : ""

  if (!isDocumentExtension(extension)) {
    throw new DocumentValidationError("DOCUMENT_EXTENSION_NOT_ALLOWED")
  }

  if (
    !Number.isSafeInteger(input.fileSize) ||
    input.fileSize <= 0 ||
    input.fileSize > MAX_DOCUMENT_BYTES
  ) {
    throw new DocumentValidationError("DOCUMENT_SIZE_NOT_ALLOWED")
  }

  const definition = definitions[extension]
  const suppliedMimeType = input.mimeType?.split(";")[0]?.trim().toLowerCase()
  const mimeType =
    !suppliedMimeType || suppliedMimeType === "application/octet-stream"
      ? definition.canonicalMimeType
      : suppliedMimeType

  if (!definition.mimeTypes.includes(mimeType)) {
    throw new DocumentValidationError("DOCUMENT_MIME_NOT_ALLOWED")
  }

  return {
    originalName,
    extension,
    mimeType,
    fileSize: input.fileSize,
  }
}

function decodeText(bytes: Uint8Array) {
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes)
  } catch {
    throw new DocumentValidationError("DOCUMENT_SIGNATURE_INVALID")
  }
}

function includesAscii(bytes: Uint8Array, value: string) {
  outer: for (let index = 0; index <= bytes.length - value.length; index += 1) {
    for (let offset = 0; offset < value.length; offset += 1) {
      if (bytes[index + offset] !== value.charCodeAt(offset)) {
        continue outer
      }
    }
    return true
  }

  return false
}

function startsWithBytes(bytes: Uint8Array, signature: readonly number[]) {
  return signature.every((value, index) => bytes[index] === value)
}

export function validateDocumentSignature(
  extension: DocumentExtension,
  bytes: Uint8Array,
) {
  if (bytes.length === 0) {
    throw new DocumentValidationError("DOCUMENT_SIGNATURE_INVALID")
  }

  switch (extension) {
    case "pdf":
      if (!startsWithBytes(bytes, [0x25, 0x50, 0x44, 0x46, 0x2d])) {
        throw new DocumentValidationError("DOCUMENT_SIGNATURE_INVALID")
      }
      return
    case "docx": {
      if (!startsWithBytes(bytes, [0x50, 0x4b, 0x03, 0x04])) {
        throw new DocumentValidationError("DOCUMENT_SIGNATURE_INVALID")
      }
      if (
        !includesAscii(bytes, "[Content_Types].xml") ||
        !includesAscii(bytes, "word/")
      ) {
        throw new DocumentValidationError("DOCUMENT_SIGNATURE_INVALID")
      }
      return
    }
    case "json":
      try {
        JSON.parse(decodeText(bytes))
      } catch (error) {
        if (error instanceof DocumentValidationError) {
          throw error
        }
        throw new DocumentValidationError("DOCUMENT_SIGNATURE_INVALID")
      }
      return
    case "xml": {
      const text = decodeText(bytes).trim()
      if (!text.startsWith("<")) {
        throw new DocumentValidationError("DOCUMENT_SIGNATURE_INVALID")
      }
      return
    }
    case "html": {
      const text = decodeText(bytes).trim().toLowerCase()
      if (!text.startsWith("<!doctype html") && !text.startsWith("<html")) {
        throw new DocumentValidationError("DOCUMENT_SIGNATURE_INVALID")
      }
      return
    }
    case "txt":
    case "md":
    case "csv":
      if (bytes.includes(0)) {
        throw new DocumentValidationError("DOCUMENT_SIGNATURE_INVALID")
      }
      decodeText(bytes)
  }
}

export function validateDocumentBytes(
  extension: DocumentExtension,
  bytes: Uint8Array,
) {
  if (bytes.length <= 0 || bytes.length > MAX_DOCUMENT_BYTES) {
    throw new DocumentValidationError("DOCUMENT_SIZE_NOT_ALLOWED")
  }

  validateDocumentSignature(extension, bytes)
}

export function getDocumentAcceptAttribute() {
  return DOCUMENT_EXTENSIONS.map((extension) => `.${extension}`).join(",")
}
