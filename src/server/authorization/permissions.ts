import type { WorkspaceRole } from "@/server/db/schema/workspaces"

export type WorkspacePermission =
  | "workspace:read"
  | "workspace:update"
  | "member:read"
  | "member:invite"
  | "member:manage"
  | "project:read"
  | "project:write"
  | "document:read"
  | "document:write"
  | "provider:manage"
  | "api_key:manage"

const roleRank: Record<WorkspaceRole, number> = {
  viewer: 1,
  member: 2,
  admin: 3,
  owner: 4,
}

const permissionRank: Record<WorkspacePermission, number> = {
  "workspace:read": 1,
  "project:read": 1,
  "document:read": 1,
  "workspace:update": 3,
  "member:read": 1,
  "member:invite": 3,
  "member:manage": 3,
  "project:write": 2,
  "document:write": 2,
  "provider:manage": 3,
  "api_key:manage": 3,
}

export class AuthorizationError extends Error {
  readonly code = "WORKSPACE_PERMISSION_DENIED"

  constructor() {
    super("WORKSPACE_PERMISSION_DENIED")
    this.name = "AuthorizationError"
  }
}

export function hasPermission(
  role: WorkspaceRole,
  permission: WorkspacePermission,
) {
  return roleRank[role] >= permissionRank[permission]
}

export function assertPermission(
  role: WorkspaceRole,
  permission: WorkspacePermission,
) {
  if (!hasPermission(role, permission)) {
    throw new AuthorizationError()
  }
}
