import { NextResponse } from "next/server"
import { startDocumentIngestion } from "@/modules/documents/ingestion-service"
import {
  documentIdSchema,
  ingestDocumentSchema,
  workspaceIdSchema,
} from "@/modules/documents/schema"
import { getDb } from "@/server/db/client"
import { documentErrorResponse, requireApiUser } from "@/server/api/errors"

export const runtime = "nodejs"
export const maxDuration = 60

type RouteContext = {
  params: Promise<{ documentId: string }>
}

export async function POST(request: Request, context: RouteContext) {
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
    const input = ingestDocumentSchema.parse(
      await request.json().catch(() => ({})),
    )

    const result = await startDocumentIngestion(
      getDb(),
      user.id,
      workspaceId,
      documentId,
      input.strategy,
    )

    return NextResponse.json(result)
  } catch (error) {
    return documentErrorResponse(error)
  }
}
