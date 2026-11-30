import { NextResponse } from "next/server"
import { listDocumentChunks } from "@/modules/documents/ingestion-service"
import {
  chunkQuerySchema,
  documentIdSchema,
  workspaceIdSchema,
} from "@/modules/documents/schema"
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

    const query = chunkQuerySchema.parse({
      limit: new URL(request.url).searchParams.get("limit") ?? undefined,
      offset: new URL(request.url).searchParams.get("offset") ?? undefined,
    })

    const result = await listDocumentChunks(
      getDb(),
      user.id,
      workspaceId,
      documentId,
      query,
    )

    return NextResponse.json(result, {
      headers: { "Cache-Control": "private, no-store" },
    })
  } catch (error) {
    return documentErrorResponse(error)
  }
}
