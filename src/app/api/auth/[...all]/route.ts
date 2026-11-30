import type { NextRequest } from "next/server"
import { toNextJsHandler } from "better-auth/next-js"

export async function GET(request: NextRequest) {
  const { auth } = await import("@/server/auth/config")
  return toNextJsHandler(auth).GET(request)
}

export async function POST(request: NextRequest) {
  const { auth } = await import("@/server/auth/config")
  return toNextJsHandler(auth).POST(request)
}
