import "server-only"

import { and, eq, isNull } from "drizzle-orm"
import type { Database } from "@/server/db/client"
import {
  users,
  workspaceMembers,
  workspaces,
  type Workspace,
  type WorkspaceMember,
} from "@/server/db/schema"
import {
  assertPermission,
  AuthorizationError,
  type WorkspacePermission,
} from "./permissions"

export type WorkspaceAccess = {
  workspace: Workspace
  membership: WorkspaceMember
}

export async function requireWorkspaceAccess(
  db: Database,
  userId: string,
  workspaceId: string,
): Promise<WorkspaceAccess> {
  const [access] = await db
    .select({ workspace: workspaces, membership: workspaceMembers })
    .from(workspaceMembers)
    .innerJoin(workspaces, eq(workspaces.id, workspaceMembers.workspaceId))
    .innerJoin(users, eq(users.id, workspaceMembers.userId))
    .where(
      and(
        eq(workspaceMembers.workspaceId, workspaceId),
        eq(workspaceMembers.userId, userId),
        eq(workspaceMembers.status, "active"),
        eq(workspaces.isActive, true),
        isNull(workspaces.deletedAt),
        eq(users.isActive, true),
      ),
    )
    .limit(1)

  if (!access) {
    throw new AuthorizationError()
  }

  return access
}

export async function assertWorkspacePermission(
  db: Database,
  userId: string,
  workspaceId: string,
  permission: WorkspacePermission,
) {
  const access = await requireWorkspaceAccess(db, userId, workspaceId)
  assertPermission(access.membership.role, permission)
  return access
}
