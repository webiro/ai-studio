import { NextResponse } from "next/server"
import { createKnowledgeBase } from "@/modules/documents/service"
import { createKnowledgeBaseSchema } from "@/modules/documents/schema"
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

    const input = createKnowledgeBaseSchema.parse(await request.json())
    const knowledgeBase = await createKnowledgeBase(getDb(), user.id, input)

    return NextResponse.json({ knowledgeBase }, { status: 201 })
  } catch (error) {
    return documentErrorResponse(error)
  }
}
