import { describe, expect, it } from "vitest"
import { isAccountActive } from "@/server/auth/policy"

describe("account session policy", () => {
  it("accepts only an explicitly active user", () => {
    expect(isAccountActive({ isActive: true })).toBe(true)
    expect(isAccountActive({ isActive: false })).toBe(false)
    expect(isAccountActive({})).toBe(false)
    expect(isAccountActive(null)).toBe(false)
    expect(isAccountActive(undefined)).toBe(false)
  })
})
