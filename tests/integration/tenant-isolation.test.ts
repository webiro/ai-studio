import { createHash, randomBytes } from "node:crypto"
import { and, eq, inArray, or, sql } from "drizzle-orm"
import { drizzle } from "drizzle-orm/node-postgres"
import { Pool } from "pg"
import { afterAll, beforeAll, describe, expect, it } from "vitest"
import {
  acceptInvitation,
  createWorkspace,
  getInvitationByToken,
  inviteMember,
  updateWorkspaceMember,
} from "@/modules/workspaces/service"
import { AuthorizationError } from "@/server/authorization/permissions"
import { requireWorkspaceAccess } from "@/server/authorization/workspace-access"
import * as schema from "@/server/db/schema"
import {
  createTenantRepository,
  TenantIsolationError,
} from "@/server/repositories/tenant-repository"

const connectionString = process.env.TEST_DATABASE_URL

if (!connectionString) {
  throw new Error("TEST_DATABASE_URL is required for integration tests.")
}

const pool = new Pool({ connectionString, max: 1 })
const db = drizzle(pool, { schema })
const userIds: string[] = []
const workspaceIds: string[] = []
const embeddingProfileIds: string[] = []

async function createUser(label: string, isActive = true) {
  const id = `test-${label}-${randomBytes(8).toString("hex")}`
  const [user] = await db
    .insert(schema.users)
    .values({
      id,
      name: label,
      email: `${id}@example.com`,
      emailVerified: true,
      isActive,
    })
    .returning()
  userIds.push(user.id)
  return user
}

async function createWorkspaceFor(userId: string, label: string) {
  const workspace = await createWorkspace(db, userId, {
    name: label,
    slug: `test-${label}-${randomBytes(6).toString("hex")}`,
    locale: "fa",
  })
  workspaceIds.push(workspace.id)
  return workspace
}

async function createFixture(userId: string, label: string) {
  const workspace = await createWorkspaceFor(userId, label)
  const repository = createTenantRepository(db, workspace.id)
  const project = await repository.projects.create({
    name: `${label} project`,
    slug: `${label}-project`,
    createdByUserId: userId,
  })
  const [knowledgeBase] = await db
    .insert(schema.knowledgeBases)
    .values({
      workspaceId: workspace.id,
      projectId: project.id,
      name: `${label} knowledge`,
      createdByUserId: userId,
    })
    .returning()
  const document = await repository.documents.create({
    projectId: project.id,
    knowledgeBaseId: knowledgeBase.id,
    uploadedByUserId: userId,
    originalName: `${label}.txt`,
    blobPath: `${workspace.id}/${label}.txt`,
    mimeType: "text/plain",
    extension: "txt",
    fileSize: 12,
    sha256: createHash("sha256").update(label).digest("hex"),
  })
  const [assistant] = await db
    .insert(schema.assistants)
    .values({
      workspaceId: workspace.id,
      projectId: project.id,
      name: `${label} assistant`,
      systemPrompt: "Answer only from provided sources.",
      model: "test-model",
      createdByUserId: userId,
    })
    .returning()
  const conversation = await repository.conversations.create({
    projectId: project.id,
    assistantId: assistant.id,
    userId,
  })
  const apiKey = await repository.apiKeys.create({
    name: `${label} key`,
    scopes: ["workspace:read"],
    createdByUserId: userId,
  })

  return {
    workspace,
    repository,
    project,
    knowledgeBase,
    document,
    assistant,
    conversation,
    apiKey,
  }
}

beforeAll(async () => {
  await db.execute(sql`select 1`)
})

afterAll(async () => {
  if (workspaceIds.length > 0) {
    await db
      .delete(schema.auditLogs)
      .where(
        or(
          inArray(schema.auditLogs.workspaceId, workspaceIds),
          userIds.length > 0
            ? inArray(schema.auditLogs.userId, userIds)
            : undefined,
        ),
      )
  }

  if (embeddingProfileIds.length > 0) {
    await db
      .delete(schema.embeddingGenerations)
      .where(inArray(schema.embeddingGenerations.workspaceId, workspaceIds))
    await db
      .delete(schema.embeddingProfiles)
      .where(inArray(schema.embeddingProfiles.id, embeddingProfileIds))
  }

  if (workspaceIds.length > 0) {
    await db
      .delete(schema.workspaces)
      .where(inArray(schema.workspaces.id, workspaceIds))
  }

  if (userIds.length > 0) {
    await db.delete(schema.users).where(inArray(schema.users.id, userIds))
  }

  await pool.end()
})

describe("PostgreSQL foundation", () => {
  it("applies the versioned schema and pgvector", async () => {
    const extensions = await db.execute(
      sql`select extversion from pg_extension where extname = 'vector'`,
    )
    const tables = await db.execute<{ count: number }>(
      sql`select count(*)::int as count from information_schema.tables where table_schema = 'public'`,
    )

    expect(extensions.rows).toHaveLength(1)
    expect(tables.rows[0]?.count).toBeGreaterThanOrEqual(31)
  })

  it("enforces embedding dimensions against vector_dims", async () => {
    const user = await createUser("embedding-owner")
    const workspace = await createWorkspaceFor(user.id, "embedding")
    const repository = createTenantRepository(db, workspace.id)
    const project = await repository.projects.create({
      name: "Embedding project",
      slug: "embedding-project",
      createdByUserId: user.id,
    })
    const [knowledgeBase] = await db
      .insert(schema.knowledgeBases)
      .values({
        workspaceId: workspace.id,
        projectId: project.id,
        name: "Embedding knowledge",
        createdByUserId: user.id,
      })
      .returning()
    const document = await repository.documents.create({
      projectId: project.id,
      knowledgeBaseId: knowledgeBase.id,
      uploadedByUserId: user.id,
      originalName: "embedding.txt",
      blobPath: `${workspace.id}/embedding.txt`,
      mimeType: "text/plain",
      extension: "txt",
      fileSize: 12,
      sha256: createHash("sha256").update("embedding").digest("hex"),
    })
    const [documentVersion] = await db
      .insert(schema.documentVersions)
      .values({
        workspaceId: workspace.id,
        documentId: document.id,
        version: 1,
        blobPath: document.blobPath,
        sha256: document.sha256,
        fileSize: document.fileSize,
      })
      .returning()
    const [chunk] = await db
      .insert(schema.chunks)
      .values({
        workspaceId: workspace.id,
        projectId: project.id,
        knowledgeBaseId: knowledgeBase.id,
        documentId: document.id,
        documentVersionId: documentVersion.id,
        chunkIndex: 0,
        content: "embedding dimension test",
        contentHash: createHash("sha256").update("chunk").digest("hex"),
      })
      .returning()
    const [provider] = await db
      .insert(schema.providers)
      .values({
        workspaceId: workspace.id,
        name: "Embedding provider",
        driver: "custom",
        baseUrl: "https://example.com/v1",
        createdByUserId: user.id,
      })
      .returning()
    const [profile] = await db
      .insert(schema.embeddingProfiles)
      .values({
        workspaceId: workspace.id,
        providerId: provider.id,
        name: "Three dimensions",
        model: "test-embedding",
        dimensions: 3,
      })
      .returning()
    embeddingProfileIds.push(profile.id)
    const [generation] = await db
      .insert(schema.embeddingGenerations)
      .values({
        workspaceId: workspace.id,
        knowledgeBaseId: knowledgeBase.id,
        embeddingProfileId: profile.id,
        totalChunks: 1,
      })
      .returning()

    await expect(
      db.insert(schema.chunkEmbeddings).values({
        workspaceId: workspace.id,
        generationId: generation.id,
        chunkId: chunk.id,
        embedding: [0.1, 0.2],
        dimensions: 3,
        model: "test-embedding",
      }),
    ).rejects.toThrow()

    await expect(
      db.insert(schema.chunkEmbeddings).values({
        workspaceId: workspace.id,
        generationId: generation.id,
        chunkId: chunk.id,
        embedding: [0.1, 0.2, 0.3],
        dimensions: 3,
        model: "test-embedding",
      }),
    ).resolves.toBeDefined()
  })
})

describe("tenant isolation and workspace policy", () => {
  it("blocks cross-tenant reads, writes, and revocations", async () => {
    const userA = await createUser("tenant-a")
    const userB = await createUser("tenant-b")
    const fixtureA = await createFixture(userA.id, "tenant-a")
    const fixtureB = await createFixture(userB.id, "tenant-b")

    expect(
      await fixtureA.repository.projects.get(fixtureB.project.id),
    ).toBeNull()
    expect(
      await fixtureA.repository.documents.get(fixtureB.document.id),
    ).toBeNull()
    expect(
      await fixtureA.repository.conversations.get(fixtureB.conversation.id),
    ).toBeNull()
    expect(
      await fixtureA.repository.apiKeys.get(fixtureB.apiKey.apiKey.id),
    ).toBeNull()
    expect(
      await fixtureA.repository.apiKeys.revoke(fixtureB.apiKey.apiKey.id),
    ).toBeNull()

    await expect(
      fixtureA.repository.documents.create({
        projectId: fixtureB.project.id,
        knowledgeBaseId: fixtureB.knowledgeBase.id,
        uploadedByUserId: userA.id,
        originalName: "cross-tenant.txt",
        blobPath: "cross-tenant.txt",
        mimeType: "text/plain",
        extension: "txt",
        fileSize: 12,
        sha256: createHash("sha256").update("cross-tenant").digest("hex"),
      }),
    ).rejects.toBeInstanceOf(TenantIsolationError)

    await expect(
      fixtureA.repository.conversations.create({
        projectId: fixtureB.project.id,
        assistantId: fixtureB.assistant.id,
        userId: userA.id,
      }),
    ).rejects.toBeInstanceOf(TenantIsolationError)

    const projects = await fixtureA.repository.projects.list()
    const documents = await fixtureA.repository.documents.list()
    const conversations = await fixtureA.repository.conversations.list()
    const apiKeys = await fixtureA.repository.apiKeys.list()
    expect(projects.map((item) => item.id)).toEqual([fixtureA.project.id])
    expect(documents.map((item) => item.id)).toEqual([fixtureA.document.id])
    expect(conversations.map((item) => item.id)).toEqual([
      fixtureA.conversation.id,
    ])
    expect(apiKeys.map((item) => item.id)).toEqual([fixtureA.apiKey.apiKey.id])
    expect(apiKeys[0]).not.toHaveProperty("keyHash")
  })

  it("stores only a SHA-256 hash of API keys", async () => {
    const user = await createUser("api-key-owner")
    const fixture = await createFixture(user.id, "api-key")
    const [stored] = await db
      .select()
      .from(schema.apiKeys)
      .where(eq(schema.apiKeys.id, fixture.apiKey.apiKey.id))

    expect(stored.keyHash).toBe(
      createHash("sha256").update(fixture.apiKey.rawKey).digest("hex"),
    )
    expect(stored.keyHash).not.toBe(fixture.apiKey.rawKey)
    expect(stored.prefix).toBe(fixture.apiKey.rawKey.slice(0, 12))
  })

  it("denies suspended memberships and inactive users", async () => {
    const user = await createUser("suspended-user")
    const workspace = await createWorkspaceFor(user.id, "suspended")
    const [membership] = await db
      .select()
      .from(schema.workspaceMembers)
      .where(
        and(
          eq(schema.workspaceMembers.workspaceId, workspace.id),
          eq(schema.workspaceMembers.userId, user.id),
        ),
      )

    await db
      .update(schema.workspaceMembers)
      .set({ status: "suspended" })
      .where(eq(schema.workspaceMembers.id, membership.id))
    await expect(
      requireWorkspaceAccess(db, user.id, workspace.id),
    ).rejects.toBeInstanceOf(AuthorizationError)

    await db
      .update(schema.workspaceMembers)
      .set({ status: "active" })
      .where(eq(schema.workspaceMembers.id, membership.id))
    await db
      .update(schema.users)
      .set({ isActive: false })
      .where(eq(schema.users.id, user.id))
    await expect(
      requireWorkspaceAccess(db, user.id, workspace.id),
    ).rejects.toBeInstanceOf(AuthorizationError)
  })

  it("hashes invitations and accepts them only for the invited email", async () => {
    const owner = await createUser("invitation-owner")
    const invitee = await createUser("invitation-invitee")
    const otherUser = await createUser("invitation-other")
    const workspace = await createWorkspaceFor(owner.id, "invitation")
    const { invitation, token } = await inviteMember(
      db,
      owner.id,
      workspace.id,
      {
        email: invitee.email,
        role: "member",
      },
    )

    expect(invitation.tokenHash).toBe(
      createHash("sha256").update(token).digest("hex"),
    )
    expect(invitation.tokenHash).not.toBe(token)

    const loaded = await getInvitationByToken(db, token)
    expect(loaded?.invitation.id).toBe(invitation.id)
    expect(loaded?.isExpired).toBe(false)

    await expect(acceptInvitation(db, otherUser, token)).rejects.toMatchObject({
      code: "INVITATION_EMAIL_MISMATCH",
    })

    await expect(acceptInvitation(db, invitee, token)).resolves.toMatchObject({
      id: workspace.id,
    })
    await expect(acceptInvitation(db, invitee, token)).rejects.toMatchObject({
      code: "INVITATION_INVALID",
    })

    const [membership] = await db
      .select()
      .from(schema.workspaceMembers)
      .where(
        and(
          eq(schema.workspaceMembers.workspaceId, workspace.id),
          eq(schema.workspaceMembers.userId, invitee.id),
        ),
      )
    expect(membership).toMatchObject({ role: "member", status: "active" })
  })

  it("enforces owner and admin role boundaries", async () => {
    const owner = await createUser("role-owner")
    const admin = await createUser("role-admin")
    const secondAdmin = await createUser("role-second-admin")
    const member = await createUser("role-member")
    const workspace = await createWorkspaceFor(owner.id, "roles")

    const [adminMembership] = await db
      .insert(schema.workspaceMembers)
      .values({
        workspaceId: workspace.id,
        userId: admin.id,
        role: "admin",
        status: "active",
      })
      .returning()
    await db.insert(schema.workspaceMembers).values({
      workspaceId: workspace.id,
      userId: secondAdmin.id,
      role: "admin",
      status: "active",
    })
    const [memberMembership] = await db
      .insert(schema.workspaceMembers)
      .values({
        workspaceId: workspace.id,
        userId: member.id,
        role: "member",
        status: "active",
      })
      .returning()

    await expect(
      updateWorkspaceMember(db, admin.id, workspace.id, memberMembership.id, {
        role: "admin",
        status: "active",
      }),
    ).rejects.toMatchObject({ code: "WORKSPACE_ADMIN_ROLE_FORBIDDEN" })
    await expect(
      updateWorkspaceMember(
        db,
        secondAdmin.id,
        workspace.id,
        adminMembership.id,
        {
          role: "member",
          status: "active",
        },
      ),
    ).rejects.toMatchObject({ code: "WORKSPACE_ADMIN_ROLE_FORBIDDEN" })

    await expect(
      updateWorkspaceMember(db, owner.id, workspace.id, memberMembership.id, {
        role: "admin",
        status: "active",
      }),
    ).resolves.toMatchObject({ role: "admin", status: "active" })
  })
})
