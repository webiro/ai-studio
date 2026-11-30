import { NextRequest } from "next/server"
import { describe, expect, it, vi } from "vitest"

const handlers = {
  GET: vi.fn().mockResolvedValue(new Response("get")),
  POST: vi.fn().mockResolvedValue(new Response("post")),
}

vi.mock("better-auth/next-js", () => ({
  toNextJsHandler: vi.fn(() => handlers),
}))

vi.mock("@/server/auth/config", () => ({
  auth: {},
}))

import { GET, POST } from "@/app/api/auth/[...all]/route"

describe("Better Auth route handler", () => {
  it("mounts GET and POST handlers", async () => {
    const getResponse = await GET(
      new NextRequest("http://localhost/api/auth/get-session"),
    )
    const postResponse = await POST(
      new NextRequest("http://localhost/api/auth/sign-in/email", {
        method: "POST",
      }),
    )

    expect(await getResponse.text()).toBe("get")
    expect(await postResponse.text()).toBe("post")
    expect(handlers.GET).toHaveBeenCalledOnce()
    expect(handlers.POST).toHaveBeenCalledOnce()
  })
})
