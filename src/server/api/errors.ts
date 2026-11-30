import { NextResponse } from "next/server"
import { ZodError } from "zod"
import { AuthorizationError } from "@/server/authorization/permissions"
import { BlobStorageError } from "@/server/storage/vercel-blob"
import { DocumentError } from "@/modules/documents/service"
import { DocumentValidationError } from "@/modules/documents/file-validation"
import {
  DocumentIngestionError,
  DocumentParseError,
} from "@/modules/documents/ingestion/errors"

const documentErrorStatus: Record<string, number> = {
  TENANT_RESOURCE_NOT_FOUND: 404,
  DOCUMENT_DUPLICATE: 409,
  PROJECT_SLUG_TAKEN: 409,
  KNOWLEDGE_BASE_NAME_TAKEN: 409,
  DOCUMENT_UPLOAD_EXPIRED: 410,
  DOCUMENT_UPLOAD_PATH_MISMATCH: 400,
  DOCUMENT_UPLOAD_INCONSISTENT: 409,
  BLOB_NOT_CONFIGURED: 503,
}

const blobErrorStatus: Record<string, number> = {
  BLOB_NOT_CONFIGURED: 503,
  BLOB_NOT_FOUND: 404,
  BLOB_INVALID_URL: 400,
  BLOB_METADATA_MISMATCH: 422,
  BLOB_READ_FAILED: 502,
  BLOB_DELETE_FAILED: 502,
}

const ingestionErrorStatus: Record<string, number> = {
  TENANT_RESOURCE_NOT_FOUND: 404,
  DOCUMENT_VERSION_NOT_FOUND: 409,
  DOCUMENT_INGESTION_IN_PROGRESS: 409,
  DOCUMENT_INGESTION_TIMEOUT: 409,
  DOCUMENT_NO_TEXT: 422,
  DOCUMENT_TEXT_INVALID_ENCODING: 422,
  DOCUMENT_CSV_INVALID: 422,
  DOCUMENT_JSON_INVALID: 422,
  DOCUMENT_XML_INVALID: 422,
  DOCUMENT_PAGE_LIMIT_EXCEEDED: 413,
  DOCUMENT_STRUCTURE_TOO_DEEP: 422,
  DOCUMENT_STRUCTURE_TOO_LARGE: 413,
  DOCUMENT_PARSE_FAILED: 422,
  BLOB_NOT_FOUND: 404,
  BLOB_METADATA_MISMATCH: 422,
  BLOB_READ_FAILED: 502,
}

export function documentErrorResponse(error: unknown) {
  if (error instanceof ZodError) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR" } },
      { status: 400 },
    )
  }

  if (error instanceof AuthorizationError) {
    return NextResponse.json({ error: { code: error.code } }, { status: 403 })
  }

  if (error instanceof DocumentValidationError) {
    return NextResponse.json({ error: { code: error.code } }, { status: 422 })
  }

  if (error instanceof DocumentError) {
    return NextResponse.json(
      { error: { code: error.code } },
      { status: documentErrorStatus[error.code] ?? 400 },
    )
  }

  if (error instanceof BlobStorageError) {
    return NextResponse.json(
      { error: { code: error.code } },
      { status: blobErrorStatus[error.code] ?? 502 },
    )
  }

  if (error instanceof DocumentParseError) {
    return NextResponse.json(
      { error: { code: error.code } },
      { status: ingestionErrorStatus[error.code] ?? 422 },
    )
  }

  if (error instanceof DocumentIngestionError) {
    return NextResponse.json(
      { error: { code: error.code } },
      { status: ingestionErrorStatus[error.code] ?? 500 },
    )
  }

  return NextResponse.json(
    { error: { code: "INTERNAL_ERROR" } },
    { status: 500 },
  )
}

export async function requireApiUser() {
  const { getSession } = await import("@/server/auth/session")
  const session = await getSession()

  if (!session) {
    return null
  }

  return session.user
}
