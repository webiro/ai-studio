import { describe, expect, it } from "vitest"
import {
  assertPermission,
  hasPermission,
  AuthorizationError,
  type WorkspacePermission,
} from "@/server/authorization/permissions"
import type { WorkspaceRole } from "@/server/db/schema/workspaces"

describe("workspace permissions", () => {
  it.each<[WorkspaceRole, WorkspacePermission, boolean]>([
    ["viewer", "workspace:read", true],
    ["viewer", "member:read", true],
    ["viewer", "project:write", false],
    ["member", "project:write", true],
    ["member", "document:write", true],
    ["member", "member:invite", false],
    ["admin", "member:invite", true],
    ["admin", "provider:manage", true],
    ["owner", "api_key:manage", true],
  ])("maps %s permission %s to %s", (role, permission, expected) => {
    expect(hasPermission(role, permission)).toBe(expected)
  })

  it("throws a stable authorization error", () => {
    expect(() => assertPermission("viewer", "member:manage")).toThrow(
      AuthorizationError,
    )
  })
})
