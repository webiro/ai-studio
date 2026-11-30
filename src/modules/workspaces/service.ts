import { createHash, randomBytes } from "node:crypto"
import { and, asc, eq, isNull, ne, sql } from "drizzle-orm"
import type { Database } from "@/server/db/client"
import {
  auditLogs,
  users,
  workspaceInvitations,
  workspaceMembers,
  workspaceQuotas,
  workspaces,
  type WorkspaceRole,
} from "@/server/db/schema"
import { assertWorkspacePermission } from "@/server/authorization/workspace-access"
import {
  createWorkspaceSchema,
  inviteMemberSchema,
  updateMemberSchema,
  type CreateWorkspaceInput,
  type InviteMemberInput,
  type UpdateMemberInput,
} from "./schema"

export class WorkspaceError extends Error {
  constructor(readonly code: string) {
    super(code)
    this.name = "WorkspaceError"
  }
}

function slugify(value: string) {
  const slug = value
    .normalize("NFKD")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")

  return slug.length >= 2
    ? slug.slice(0, 64)
    : `workspace-${randomBytes(6).toString("hex")}`
}

function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex")
}

export async function createWorkspace(
  db: Database,
  userId: string,
  input: CreateWorkspaceInput,
) {
  const data = createWorkspaceSchema.parse(input)
  const slug = data.slug ?? slugify(data.name)

  const [existing] = await db
    .select({ id: workspaces.id })
    .from(workspaces)
    .where(eq(workspaces.slug, slug))
    .limit(1)

  if (existing) {
    throw new WorkspaceError("WORKSPACE_SLUG_TAKEN")
  }

  return db.transaction(async (tx) => {
    const [workspace] = await tx
      .insert(workspaces)
      .values({
        name: data.name,
        slug,
        locale: data.locale,
        createdByUserId: userId,
      })
      .returning()

    await tx.insert(workspaceMembers).values({
      workspaceId: workspace.id,
      userId,
      role: "owner",
      status: "active",
    })

    await tx.insert(workspaceQuotas).values({ workspaceId: workspace.id })

    await tx.insert(auditLogs).values({
      workspaceId: workspace.id,
      userId,
      action: "workspace.create",
      entityType: "workspace",
      entityId: workspace.id,
    })

    return workspace
  })
}

export async function listWorkspacesForUser(db: Database, userId: string) {
  return db
    .select({ workspace: workspaces, role: workspaceMembers.role })
    .from(workspaceMembers)
    .innerJoin(workspaces, eq(workspaces.id, workspaceMembers.workspaceId))
    .innerJoin(users, eq(users.id, workspaceMembers.userId))
    .where(
      and(
        eq(workspaceMembers.userId, userId),
        eq(workspaceMembers.status, "active"),
        eq(workspaces.isActive, true),
        isNull(workspaces.deletedAt),
        eq(users.isActive, true),
      ),
    )
    .orderBy(asc(workspaces.createdAt))
}

export async function listWorkspaceMembers(
  db: Database,
  userId: string,
  workspaceId: string,
) {
  await assertWorkspacePermission(db, userId, workspaceId, "member:read")

  return db
    .select({
      id: workspaceMembers.id,
      role: workspaceMembers.role,
      status: workspaceMembers.status,
      joinedAt: workspaceMembers.joinedAt,
      userId: users.id,
      name: users.name,
      email: users.email,
    })
    .from(workspaceMembers)
    .innerJoin(users, eq(users.id, workspaceMembers.userId))
    .where(eq(workspaceMembers.workspaceId, workspaceId))
    .orderBy(asc(workspaceMembers.joinedAt))
}

export async function inviteMember(
  db: Database,
  userId: string,
  workspaceId: string,
  input: InviteMemberInput,
) {
  await assertWorkspacePermission(db, userId, workspaceId, "member:invite")
  const data = inviteMemberSchema.parse(input)
  const token = randomBytes(32).toString("base64url")
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)

  const [existingMember] = await db
    .select({ id: workspaceMembers.id })
    .from(workspaceMembers)
    .innerJoin(users, eq(users.id, workspaceMembers.userId))
    .where(
      and(
        eq(workspaceMembers.workspaceId, workspaceId),
        eq(users.email, data.email),
      ),
    )
    .limit(1)

  if (existingMember) {
    throw new WorkspaceError("WORKSPACE_MEMBER_ALREADY_EXISTS")
  }

  const [invitation] = await db.transaction(async (tx) => {
    const created = await tx
      .insert(workspaceInvitations)
      .values({
        workspaceId,
        email: data.email,
        role: data.role,
        tokenHash: hashToken(token),
        invitedByUserId: userId,
        expiresAt,
      })
      .returning()

    await tx.insert(auditLogs).values({
      workspaceId,
      userId,
      action: "workspace.invitation.create",
      entityType: "workspace_invitation",
      entityId: created[0].id,
      context: { role: data.role },
    })

    return created
  })

  return { invitation, token, expiresAt }
}

export async function getInvitationByToken(db: Database, token: string) {
  const [result] = await db
    .select({
      invitation: workspaceInvitations,
      workspace: workspaces,
      isExpired: sql<boolean>`${workspaceInvitations.expiresAt} <= now()`,
    })
    .from(workspaceInvitations)
    .innerJoin(workspaces, eq(workspaces.id, workspaceInvitations.workspaceId))
    .where(eq(workspaceInvitations.tokenHash, hashToken(token)))
    .limit(1)

  return result ?? null
}

export async function acceptInvitation(
  db: Database,
  user: { id: string; email: string },
  token: string,
) {
  const email = user.email.trim().toLowerCase()

  return db.transaction(async (tx) => {
    const [result] = await tx
      .select({ invitation: workspaceInvitations, workspace: workspaces })
      .from(workspaceInvitations)
      .innerJoin(
        workspaces,
        eq(workspaces.id, workspaceInvitations.workspaceId),
      )
      .where(eq(workspaceInvitations.tokenHash, hashToken(token)))
      .limit(1)
      .for("update", { of: workspaceInvitations })

    if (!result) {
      throw new WorkspaceError("INVITATION_NOT_FOUND")
    }

    const { invitation, workspace } = result

    if (
      invitation.status !== "pending" ||
      invitation.expiresAt.getTime() <= Date.now()
    ) {
      throw new WorkspaceError("INVITATION_INVALID")
    }

    if (invitation.email !== email) {
      throw new WorkspaceError("INVITATION_EMAIL_MISMATCH")
    }

    if (!workspace.isActive || workspace.deletedAt) {
      throw new WorkspaceError("WORKSPACE_UNAVAILABLE")
    }

    await tx
      .insert(workspaceMembers)
      .values({
        workspaceId: invitation.workspaceId,
        userId: user.id,
        role: invitation.role,
        status: "active",
        invitedByUserId: invitation.invitedByUserId,
      })
      .onConflictDoUpdate({
        target: [workspaceMembers.workspaceId, workspaceMembers.userId],
        set: { status: "active", updatedAt: new Date() },
      })

    await tx
      .update(workspaceInvitations)
      .set({
        status: "accepted",
        acceptedAt: new Date(),
        updatedAt: new Date(),
      })
      .where(eq(workspaceInvitations.id, invitation.id))

    await tx.insert(auditLogs).values({
      workspaceId: invitation.workspaceId,
      userId: user.id,
      action: "workspace.invitation.accept",
      entityType: "workspace_invitation",
      entityId: invitation.id,
    })

    return workspace
  })
}

export async function updateWorkspaceMember(
  db: Database,
  userId: string,
  workspaceId: string,
  memberId: string,
  input: UpdateMemberInput,
) {
  const access = await assertWorkspacePermission(
    db,
    userId,
    workspaceId,
    "member:manage",
  )
  const data = updateMemberSchema.parse(input)

  return db.transaction(async (tx) => {
    const [member] = await tx
      .select()
      .from(workspaceMembers)
      .where(
        and(
          eq(workspaceMembers.id, memberId),
          eq(workspaceMembers.workspaceId, workspaceId),
        ),
      )
      .limit(1)
      .for("update")

    if (!member || member.role === "owner") {
      throw new WorkspaceError("WORKSPACE_MEMBER_NOT_MANAGEABLE")
    }

    if (member.userId === userId) {
      throw new WorkspaceError("WORKSPACE_SELF_UPDATE_FORBIDDEN")
    }

    if (
      access.membership.role === "admin" &&
      (member.role === "admin" || data.role === "admin")
    ) {
      throw new WorkspaceError("WORKSPACE_ADMIN_ROLE_FORBIDDEN")
    }

    const [updated] = await tx
      .update(workspaceMembers)
      .set({ role: data.role, status: data.status, updatedAt: new Date() })
      .where(
        and(
          eq(workspaceMembers.id, memberId),
          eq(workspaceMembers.workspaceId, workspaceId),
          ne(workspaceMembers.role, "owner"),
        ),
      )
      .returning()

    await tx.insert(auditLogs).values({
      workspaceId,
      userId,
      action: "workspace.member.update",
      entityType: "workspace_member",
      entityId: memberId,
      context: { role: data.role, status: data.status },
    })

    return updated
  })
}

export function canAssignRole(actorRole: WorkspaceRole, role: WorkspaceRole) {
  if (actorRole === "owner") return role !== "owner"
  if (actorRole === "admin") return role === "member" || role === "viewer"
  return false
}
