import { handleUpload, type HandleUploadBody } from "@vercel/blob/client"
import { NextResponse } from "next/server"
import {
  authorizeUploadToken,
  DocumentError,
  finalizeUpload,
} from "@/modules/documents/service"
import { documentIdSchema } from "@/modules/documents/schema"
import { getDb } from "@/server/db/client"
import { documentErrorResponse, requireApiUser } from "@/server/api/errors"
import { isBlobStorageConfigured } from "@/server/storage/vercel-blob"

export const runtime = "nodejs"

function parseTokenPayload(tokenPayload: string | null | undefined) {
  if (!tokenPayload) {
    throw new DocumentError("DOCUMENT_UPLOAD_INCONSISTENT")
  }

  let parsed: unknown
  try {
    parsed = JSON.parse(tokenPayload)
  } catch {
    throw new DocumentError("DOCUMENT_UPLOAD_INCONSISTENT")
  }

  if (
    typeof parsed !== "object" ||
    parsed === null ||
    !("uploadId" in parsed)
  ) {
    throw new DocumentError("DOCUMENT_UPLOAD_INCONSISTENT")
  }

  return { uploadId: documentIdSchema.parse(parsed.uploadId) }
}

export async function POST(request: Request) {
  try {
    if (!isBlobStorageConfigured()) {
      return NextResponse.json(
        { error: { code: "BLOB_NOT_CONFIGURED" } },
        { status: 503 },
      )
    }

    const body = (await request.json()) as HandleUploadBody
    const result = await handleUpload({
      body,
      request,
      onBeforeGenerateToken: async (pathname, clientPayload) => {
        const user = await requireApiUser()
        if (!user) {
          throw new Error("UNAUTHENTICATED")
        }

        const { uploadId } = parseTokenPayload(clientPayload ?? "{}")
        return authorizeUploadToken(getDb(), user.id, uploadId, pathname)
      },
      onUploadCompleted: async ({ blob, tokenPayload }) => {
        const { uploadId } = parseTokenPayload(tokenPayload)
        await finalizeUpload(getDb(), uploadId, {
          url: blob.url,
          pathname: blob.pathname,
        })
      },
    })

    return NextResponse.json(result)
  } catch (error) {
    if (error instanceof Error && error.message === "UNAUTHENTICATED") {
      return NextResponse.json(
        { error: { code: "UNAUTHENTICATED" } },
        { status: 401 },
      )
    }
    return documentErrorResponse(error)
  }
}
