import { describe, expect, it } from "vitest"
import { en } from "@/i18n/dictionaries/en"
import { fa } from "@/i18n/dictionaries/fa"
import {
  defaultLocale,
  getDirection,
  getOtherLocale,
  isLocale,
  locales,
} from "@/i18n/config"

function collectKeys(value: unknown, prefix = ""): string[] {
  if (typeof value !== "object" || value === null) {
    return [prefix]
  }

  return Object.entries(value).flatMap(([key, entry]) =>
    collectKeys(entry, prefix ? `${prefix}.${key}` : key),
  )
}

describe("i18n", () => {
  it("keeps Persian and English dictionaries in parity", () => {
    expect(collectKeys(en).sort()).toEqual(collectKeys(fa).sort())
  })

  it("uses Persian as the default locale", () => {
    expect(defaultLocale).toBe("fa")
    expect(locales).toEqual(["fa", "en"])
  })

  it("resolves direction and locale switching", () => {
    expect(getDirection("fa")).toBe("rtl")
    expect(getDirection("en")).toBe("ltr")
    expect(getOtherLocale("fa")).toBe("en")
    expect(getOtherLocale("en")).toBe("fa")
  })

  it("rejects unsupported locales", () => {
    expect(isLocale("fa")).toBe(true)
    expect(isLocale("en")).toBe(true)
    expect(isLocale("de")).toBe(false)
  })
})
