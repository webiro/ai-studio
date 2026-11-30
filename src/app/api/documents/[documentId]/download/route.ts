import { NextResponse } from "next/server"
import { downloadDocument } from "@/modules/documents/service"
import { documentIdSchema, workspaceIdSchema } from "@/modules/documents/schema"
import { getDb } from "@/server/db/client"
import { documentErrorResponse, requireApiUser } from "@/server/api/errors"

export const runtime = "nodejs"

type RouteContext = {
  params: Promise<{ documentId: string }>
}

export async function GET(request: Request, context: RouteContext) {
  try {
    const user = await requireApiUser()
    if (!user) {
      return NextResponse.json(
        { error: { code: "UNAUTHENTICATED" } },
        { status: 401 },
      )
    }

    const { documentId } = await context.params
    documentIdSchema.parse(documentId)
    const workspaceId = workspaceIdSchema.parse(
      new URL(request.url).searchParams.get("workspace"),
    )

    const { document, blob } = await downloadDocument(
      getDb(),
      user.id,
      workspaceId,
      documentId,
    )
    const fallbackName = `document-${document.id}.${document.extension}`
    const encodedName = encodeURIComponent(document.originalName)

    return new NextResponse(blob.stream, {
      headers: {
        "Content-Type": blob.blob.contentType,
        "Content-Length": String(blob.blob.size ?? document.fileSize),
        "Content-Disposition": `attachment; filename="${fallbackName}"; filename*=UTF-8''${encodedName}`,
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
      },
    })
  } catch (error) {
    return documentErrorResponse(error)
  }
}
