import { NextResponse } from "next/server"
import { completeUploadForUser } from "@/modules/documents/service"
import {
  completeUploadSchema,
  documentIdSchema,
} from "@/modules/documents/schema"
import { getDb } from "@/server/db/client"
import { documentErrorResponse, requireApiUser } from "@/server/api/errors"

export const runtime = "nodejs"

type RouteContext = {
  params: Promise<{ uploadId: string }>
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

    const { uploadId } = await context.params
    documentIdSchema.parse(uploadId)
    const input = completeUploadSchema.parse(await request.json())
    const document = await completeUploadForUser(getDb(), user.id, uploadId, {
      url: input.blobUrl,
      pathname: input.blobPath,
    })

    return NextResponse.json({ document })
  } catch (error) {
    return documentErrorResponse(error)
  }
}
