import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { sendAuthEmail } from "@/server/auth/mailer"

describe("sendAuthEmail", () => {
  beforeEach(() => {
    vi.stubEnv("RESEND_API_KEY", "test-resend-key")
    vi.stubEnv("EMAIL_FROM", "Webiro <no-reply@example.com>")
  })

  afterEach(() => {
    vi.unstubAllEnvs()
    vi.unstubAllGlobals()
  })

  it("sends a text-only auth email without exposing the API key in the body", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue(new Response(null, { status: 200 }))
    vi.stubGlobal("fetch", fetchMock)

    await sendAuthEmail({
      to: "user@example.com",
      subject: "Verify",
      text: "https://example.com/verify",
    })

    expect(fetchMock).toHaveBeenCalledOnce()
    const [url, init] = fetchMock.mock.calls[0] ?? []
    expect(url).toBe("https://api.resend.com/emails")
    expect(init?.headers).toMatchObject({
      Authorization: "Bearer test-resend-key",
      "Content-Type": "application/json",
    })
    expect(init?.body).not.toContain("test-resend-key")
    expect(init?.body).toContain("user@example.com")
  })

  it("fails without making a request when email delivery is not configured", async () => {
    vi.stubEnv("RESEND_API_KEY", "")
    vi.stubEnv("EMAIL_FROM", "")
    const fetchMock = vi.fn()
    vi.stubGlobal("fetch", fetchMock)

    await expect(
      sendAuthEmail({
        to: "user@example.com",
        subject: "Verify",
        text: "https://example.com/verify",
      }),
    ).rejects.toThrow("EMAIL_DELIVERY_NOT_CONFIGURED")
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it("normalizes provider failures without returning the response body", async () => {
    vi.stubGlobal(
      "fetch",
      vi
        .fn()
        .mockResolvedValue(
          new Response("sensitive provider detail", { status: 500 }),
        ),
    )

    await expect(
      sendAuthEmail({
        to: "user@example.com",
        subject: "Verify",
        text: "https://example.com/verify",
      }),
    ).rejects.toThrow("EMAIL_DELIVERY_FAILED")
  })
})
