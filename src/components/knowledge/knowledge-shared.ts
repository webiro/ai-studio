import type { Dictionary } from "@/i18n"

export type WorkspaceRole = "owner" | "admin" | "member" | "viewer"

export const inputClassName =
  "border-input bg-background text-foreground h-10 w-full rounded-lg border px-3 text-sm outline-none transition-colors focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-50"

export type WorkspaceOption = {
  id: string
  name: string
  slug: string
  role: WorkspaceRole
}

export type ProjectItem = {
  id: string
  name: string
  slug: string
  description: string | null
}

export type KnowledgeBaseItem = {
  id: string
  projectId: string
  name: string
  description: string | null
  language: string
}

export type DocumentStatus =
  "uploaded" | "processing" | "indexed" | "failed" | "deleted"

export type DocumentItem = {
  id: string
  projectId: string
  knowledgeBaseId: string
  originalName: string
  extension: string
  fileSize: number
  status: DocumentStatus
  version: number
  pageCount: number | null
  chunkCount: number | null
  errorCode: string | null
  createdAt: string
}

export class KnowledgeApiError extends Error {
  constructor(readonly code: string) {
    super(code)
    this.name = "KnowledgeApiError"
  }
}

export async function apiRequest<T>(
  url: string,
  init?: RequestInit,
): Promise<T> {
  const response = await fetch(url, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...init?.headers,
    },
  })
  const payload = (await response.json().catch(() => null)) as
    { error?: { code?: unknown } } | T | null

  if (!response.ok) {
    const errorPayload = payload as { error?: { code?: unknown } } | null
    const code =
      typeof errorPayload?.error?.code === "string"
        ? errorPayload.error.code
        : "INTERNAL_ERROR"
    throw new KnowledgeApiError(code)
  }

  return payload as T
}

export function knowledgeError(
  code: string | undefined,
  dictionary: Dictionary,
) {
  const copy = dictionary.knowledge

  switch (code) {
    case "VALIDATION_ERROR":
      return copy.validationError
    case "PROJECT_SLUG_TAKEN":
      return copy.slugTaken
    case "KNOWLEDGE_BASE_NAME_TAKEN":
      return copy.knowledgeBaseNameTaken
    case "DOCUMENT_DUPLICATE":
      return copy.duplicate
    case "DOCUMENT_INVALID_NAME":
      return copy.invalidName
    case "DOCUMENT_EXTENSION_NOT_ALLOWED":
      return copy.extensionNotAllowed
    case "DOCUMENT_SIZE_NOT_ALLOWED":
      return copy.sizeNotAllowed
    case "DOCUMENT_MIME_NOT_ALLOWED":
      return copy.mimeNotAllowed
    case "DOCUMENT_SIGNATURE_INVALID":
      return copy.signatureInvalid
    case "BLOB_NOT_CONFIGURED":
      return copy.blobNotConfigured
    case "DOCUMENT_UPLOAD_EXPIRED":
      return copy.uploadExpired
    case "DOCUMENT_UPLOAD_PATH_MISMATCH":
    case "DOCUMENT_UPLOAD_INCONSISTENT":
      return copy.uploadInconsistent
    case "DOCUMENT_INGESTION_IN_PROGRESS":
      return copy.ingestionInProgress
    case "DOCUMENT_INGESTION_TIMEOUT":
      return copy.ingestionTimeout
    case "DOCUMENT_INGESTION_FAILED":
      return copy.ingestionFailed
    case "DOCUMENT_NO_TEXT":
      return copy.documentNoText
    case "DOCUMENT_PAGE_LIMIT_EXCEEDED":
      return copy.pageLimitExceeded
    case "DOCUMENT_STRUCTURE_TOO_DEEP":
    case "DOCUMENT_STRUCTURE_TOO_LARGE":
      return copy.structureTooLarge
    case "DOCUMENT_TEXT_INVALID_ENCODING":
    case "DOCUMENT_CSV_INVALID":
    case "DOCUMENT_JSON_INVALID":
    case "DOCUMENT_XML_INVALID":
    case "DOCUMENT_PARSE_FAILED":
      return copy.invalidStructuredFile
    case "TENANT_RESOURCE_NOT_FOUND":
    case "BLOB_NOT_FOUND":
      return copy.notFound
    case "UNAUTHENTICATED":
    case "WORKSPACE_ACCESS_DENIED":
    case "WORKSPACE_PERMISSION_DENIED":
      return copy.accessDenied
    default:
      return copy.genericError
  }
}

export function formatBytes(value: number, locale: "fa" | "en") {
  const formatter = new Intl.NumberFormat(locale === "fa" ? "fa-IR" : "en-US", {
    maximumFractionDigits: value >= 1024 * 1024 ? 1 : 0,
  })
  const size = value >= 1024 * 1024 ? value / (1024 * 1024) : value / 1024
  const unit = value >= 1024 * 1024 ? "MB" : "KB"
  return `${formatter.format(size)} ${unit}`
}

export function formatDate(value: string, locale: "fa" | "en") {
  return new Intl.DateTimeFormat(locale === "fa" ? "fa-IR" : "en-US", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Tehran",
  }).format(new Date(value))
}
