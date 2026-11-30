import { createHash, randomBytes } from "node:crypto"
import { and, desc, eq, isNull } from "drizzle-orm"
import type { Database } from "@/server/db/client"
import {
  apiKeys,
  assistants,
  conversations,
  documents,
  knowledgeBases,
  projects,
} from "@/server/db/schema"

export class TenantIsolationError extends Error {
  readonly code = "TENANT_RESOURCE_NOT_FOUND"

  constructor() {
    super("TENANT_RESOURCE_NOT_FOUND")
    this.name = "TenantIsolationError"
  }
}

export function createTenantRepository(db: Database, workspaceId: string) {
  return {
    projects: {
      list() {
        return db
          .select()
          .from(projects)
          .where(
            and(
              eq(projects.workspaceId, workspaceId),
              isNull(projects.deletedAt),
            ),
          )
          .orderBy(desc(projects.createdAt))
      },
      get(id: string) {
        return db
          .select()
          .from(projects)
          .where(
            and(
              eq(projects.id, id),
              eq(projects.workspaceId, workspaceId),
              isNull(projects.deletedAt),
            ),
          )
          .limit(1)
          .then((rows) => rows[0] ?? null)
      },
      create(input: { name: string; slug: string; createdByUserId: string }) {
        return db
          .insert(projects)
          .values({ ...input, workspaceId })
          .returning()
          .then((rows) => rows[0])
      },
    },
    documents: {
      list() {
        return db
          .select()
          .from(documents)
          .where(
            and(
              eq(documents.workspaceId, workspaceId),
              isNull(documents.deletedAt),
            ),
          )
          .orderBy(desc(documents.createdAt))
      },
      get(id: string) {
        return db
          .select()
          .from(documents)
          .where(
            and(
              eq(documents.id, id),
              eq(documents.workspaceId, workspaceId),
              isNull(documents.deletedAt),
            ),
          )
          .limit(1)
          .then((rows) => rows[0] ?? null)
      },
      async create(input: {
        projectId: string
        knowledgeBaseId: string
        uploadedByUserId: string
        originalName: string
        blobPath: string
        mimeType: string
        extension: string
        fileSize: number
        sha256: string
      }) {
        const [knowledgeBase] = await db
          .select({ id: knowledgeBases.id })
          .from(knowledgeBases)
          .innerJoin(projects, eq(projects.id, knowledgeBases.projectId))
          .where(
            and(
              eq(knowledgeBases.id, input.knowledgeBaseId),
              eq(knowledgeBases.workspaceId, workspaceId),
              eq(knowledgeBases.projectId, input.projectId),
              eq(projects.workspaceId, workspaceId),
              isNull(knowledgeBases.deletedAt),
              isNull(projects.deletedAt),
            ),
          )
          .limit(1)

        if (!knowledgeBase) {
          throw new TenantIsolationError()
        }

        return db
          .insert(documents)
          .values({ ...input, workspaceId })
          .returning()
          .then((rows) => rows[0])
      },
    },
    conversations: {
      list() {
        return db
          .select()
          .from(conversations)
          .where(
            and(
              eq(conversations.workspaceId, workspaceId),
              isNull(conversations.deletedAt),
            ),
          )
          .orderBy(desc(conversations.updatedAt))
      },
      get(id: string) {
        return db
          .select()
          .from(conversations)
          .where(
            and(
              eq(conversations.id, id),
              eq(conversations.workspaceId, workspaceId),
              isNull(conversations.deletedAt),
            ),
          )
          .limit(1)
          .then((rows) => rows[0] ?? null)
      },
      async create(input: {
        projectId: string
        assistantId: string
        userId: string
      }) {
        const [assistant] = await db
          .select({ id: assistants.id })
          .from(assistants)
          .innerJoin(projects, eq(projects.id, assistants.projectId))
          .where(
            and(
              eq(assistants.id, input.assistantId),
              eq(assistants.workspaceId, workspaceId),
              eq(assistants.projectId, input.projectId),
              eq(projects.workspaceId, workspaceId),
              isNull(assistants.deletedAt),
              isNull(projects.deletedAt),
            ),
          )
          .limit(1)

        if (!assistant) {
          throw new TenantIsolationError()
        }

        return db
          .insert(conversations)
          .values({ ...input, workspaceId })
          .returning()
          .then((rows) => rows[0])
      },
    },
    apiKeys: {
      list() {
        return db
          .select({
            id: apiKeys.id,
            name: apiKeys.name,
            prefix: apiKeys.prefix,
            scopes: apiKeys.scopes,
            lastUsedAt: apiKeys.lastUsedAt,
            expiresAt: apiKeys.expiresAt,
            revokedAt: apiKeys.revokedAt,
            createdAt: apiKeys.createdAt,
          })
          .from(apiKeys)
          .where(eq(apiKeys.workspaceId, workspaceId))
          .orderBy(desc(apiKeys.createdAt))
      },
      get(id: string) {
        return db
          .select()
          .from(apiKeys)
          .where(and(eq(apiKeys.id, id), eq(apiKeys.workspaceId, workspaceId)))
          .limit(1)
          .then((rows) => rows[0] ?? null)
      },
      create(input: {
        name: string
        scopes: string[]
        createdByUserId: string
      }) {
        const rawKey = `wbr_${randomBytes(32).toString("base64url")}`
        const keyHash = createHash("sha256").update(rawKey).digest("hex")

        return db
          .insert(apiKeys)
          .values({
            ...input,
            workspaceId,
            keyHash,
            prefix: rawKey.slice(0, 12),
          })
          .returning()
          .then((rows) => ({ apiKey: rows[0], rawKey }))
      },
      revoke(id: string) {
        return db
          .update(apiKeys)
          .set({ revokedAt: new Date(), updatedAt: new Date() })
          .where(
            and(
              eq(apiKeys.id, id),
              eq(apiKeys.workspaceId, workspaceId),
              isNull(apiKeys.revokedAt),
            ),
          )
          .returning()
          .then((rows) => rows[0] ?? null)
      },
    },
  }
}

export type TenantRepository = ReturnType<typeof createTenantRepository>
