import { NextResponse } from "next/server"
import { deleteDocument } from "@/modules/documents/service"
import { documentIdSchema, workspaceIdSchema } from "@/modules/documents/schema"
import { getDb } from "@/server/db/client"
import { documentErrorResponse, requireApiUser } from "@/server/api/errors"

export const runtime = "nodejs"

type RouteContext = {
  params: Promise<{ documentId: string }>
}

export async function DELETE(request: Request, context: RouteContext) {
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

    const document = await deleteDocument(
      getDb(),
      user.id,
      workspaceId,
      documentId,
    )

    return NextResponse.json({ document: { id: document.id } })
  } catch (error) {
    return documentErrorResponse(error)
  }
}
