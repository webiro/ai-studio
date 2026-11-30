import { describe, expect, it } from "vitest"
import {
  createWorkspaceSchema,
  inviteMemberSchema,
  updateMemberSchema,
} from "@/modules/workspaces/schema"

describe("workspace validation", () => {
  it("normalizes a valid workspace and defaults to Persian", () => {
    const result = createWorkspaceSchema.parse({
      name: "  تیم پژوهش  ",
      slug: " research-team ",
    })

    expect(result).toEqual({
      name: "تیم پژوهش",
      slug: "research-team",
      locale: "fa",
    })
  })

  it("rejects invalid slugs and short names", () => {
    expect(
      createWorkspaceSchema.safeParse({ name: "تیم", slug: "Bad Slug" })
        .success,
    ).toBe(false)
    expect(createWorkspaceSchema.safeParse({ name: "ت" }).success).toBe(false)
  })

  it("normalizes invitation emails and restricts roles", () => {
    expect(
      inviteMemberSchema.parse({
        email: " Member@Example.com ",
        role: "member",
      }),
    ).toEqual({ email: "member@example.com", role: "member" })
    expect(
      inviteMemberSchema.safeParse({
        email: "member@example.com",
        role: "owner",
      }).success,
    ).toBe(false)
  })

  it("rejects invalid member status", () => {
    expect(
      updateMemberSchema.safeParse({ role: "member", status: "deleted" })
        .success,
    ).toBe(false)
  })
})
