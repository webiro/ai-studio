import { NextResponse } from "next/server"
import { createUploadSession } from "@/modules/documents/service"
import { createUploadSchema } from "@/modules/documents/schema"
import { getDb } from "@/server/db/client"
import { documentErrorResponse, requireApiUser } from "@/server/api/errors"

export const runtime = "nodejs"

export async function POST(request: Request) {
  try {
    const user = await requireApiUser()
    if (!user) {
      return NextResponse.json(
        { error: { code: "UNAUTHENTICATED" } },
        { status: 401 },
      )
    }

    const input = createUploadSchema.parse(await request.json())
    const upload = await createUploadSession(getDb(), user.id, input)

    return NextResponse.json(
      {
        upload: {
          id: upload.id,
          blobPath: upload.blobPath,
          expiresAt: upload.expiresAt,
        },
      },
      { status: 201 },
    )
  } catch (error) {
    return documentErrorResponse(error)
  }
}
