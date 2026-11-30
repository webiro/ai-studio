import { createHash, randomBytes } from "node:crypto"
import { and, eq, inArray, or, sql } from "drizzle-orm"
import { drizzle } from "drizzle-orm/node-postgres"
import { Pool } from "pg"
import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest"
import {
  authorizeUploadToken,
  completeUploadForUser,
  createKnowledgeBase,
  createProject,
  createUploadSession,
  deleteDocument,
  downloadDocument,
  finalizeUpload,
  getDocumentForUser,
  listKnowledgeLibrary,
} from "@/modules/documents/service"
import { DocumentValidationError } from "@/modules/documents/file-validation"
import { AuthorizationError } from "@/server/authorization/permissions"
import * as schema from "@/server/db/schema"
import { createWorkspace } from "@/modules/workspaces/service"
import { BlobStorageError } from "@/server/storage/vercel-blob"

const blobMock = vi.hoisted(() => ({
  blobs: new Map<string, { bytes: Uint8Array; contentType: string }>(),
  failDelete: false,
}))

vi.mock("@vercel/blob", () => {
  function pathname(url: string) {
    return url.startsWith("https://")
      ? new URL(url).pathname.replace(/^\/+/, "")
      : url
  }

  return {
    head: vi.fn(async (url: string) => {
      const blob = blobMock.blobs.get(url)
      if (!blob) {
        const error = new Error("Blob not found")
        error.name = "BlobNotFoundError"
        throw error
      }
      return {
        url,
        pathname: pathname(url),
        contentType: blob.contentType,
        size: blob.bytes.byteLength,
        uploadedAt: new Date(),
      }
    }),
    get: vi.fn(async (url: string) => {
      const blob = blobMock.blobs.get(url)
      if (!blob) {
        const error = new Error("Blob not found")
        error.name = "BlobNotFoundError"
        throw error
      }
      return {
        statusCode: 200,
        stream: new ReadableStream<Uint8Array>({
          start(controller) {
            controller.enqueue(blob.bytes)
            controller.close()
          },
        }),
      }
    }),
    del: vi.fn(async (url: string) => {
      if (blobMock.failDelete) {
        throw new Error("Blob deletion failed")
      }
      blobMock.blobs.delete(url)
    }),
  }
})

const connectionString = process.env.TEST_DATABASE_URL

if (!connectionString) {
  throw new Error("TEST_DATABASE_URL is required for integration tests.")
}

const pool = new Pool({ connectionString, max: 1 })
const db = drizzle(pool, { schema })
const userIds: string[] = []
const workspaceIds: string[] = []
const encoder = new TextEncoder()

async function createUser(label: string) {
  const id = `document-test-${label}-${randomBytes(8).toString("hex")}`
  const [user] = await db
    .insert(schema.users)
    .values({
      id,
      name: label,
      email: `${id}@example.com`,
      emailVerified: true,
      isActive: true,
    })
    .returning()
  userIds.push(user.id)
  return user
}

async function createFixture(label: string) {
  const user = await createUser(label)
  const workspace = await createWorkspace(db, user.id, {
    name: `${label} workspace`,
    slug: `document-${label}-${randomBytes(6).toString("hex")}`,
    locale: "fa",
  })
  workspaceIds.push(workspace.id)
  const project = await createProject(db, user.id, {
    workspaceId: workspace.id,
    name: `${label} project`,
    slug: `${label}-project`,
  })
  const knowledgeBase = await createKnowledgeBase(db, user.id, {
    workspaceId: workspace.id,
    projectId: project.id,
    name: `${label} knowledge`,
  })
  return { user, workspace, project, knowledgeBase }
}

type Fixture = Awaited<ReturnType<typeof createFixture>>

async function stageUpload(
  fixture: Fixture,
  originalName: string,
  content: string | Uint8Array,
  mimeType?: string,
) {
  const bytes = typeof content === "string" ? encoder.encode(content) : content
  const upload = await createUploadSession(db, fixture.user.id, {
    workspaceId: fixture.workspace.id,
    projectId: fixture.project.id,
    knowledgeBaseId: fixture.knowledgeBase.id,
    originalName,
    fileSize: bytes.byteLength,
    mimeType,
  })
  blobMock.blobs.set(upload.blobPath, {
    bytes,
    contentType: upload.mimeType,
  })
  return upload
}

async function addMember(
  fixture: Fixture,
  label: string,
  role: "viewer" | "member",
) {
  const user = await createUser(label)
  await db.insert(schema.workspaceMembers).values({
    workspaceId: fixture.workspace.id,
    userId: user.id,
    role,
    status: "active",
  })
  return user
}

async function loadUpload(uploadId: string) {
  const [upload] = await db
    .select()
    .from(schema.documentUploads)
    .where(eq(schema.documentUploads.id, uploadId))
  return upload
}

beforeAll(async () => {
  await db.execute(sql`select 1`)
  process.env.BLOB_READ_WRITE_TOKEN = "test-only-blob-token"
})

beforeEach(() => {
  blobMock.blobs.clear()
  blobMock.failDelete = false
})

afterAll(async () => {
  if (workspaceIds.length > 0) {
    await db
      .delete(schema.auditLogs)
      .where(
        or(
          inArray(schema.auditLogs.workspaceId, workspaceIds),
          inArray(schema.auditLogs.userId, userIds),
        ),
      )
    await db
      .delete(schema.workspaces)
      .where(inArray(schema.workspaces.id, workspaceIds))
  }
  if (userIds.length > 0) {
    await db.delete(schema.users).where(inArray(schema.users.id, userIds))
  }
  await pool.end()
})

describe("document upload authorization", () => {
  it("issues tightly scoped private-upload token constraints", async () => {
    const fixture = await createFixture("token")
    const upload = await stageUpload(fixture, "token.txt", "token content")
    const before = Date.now()

    const constraints = await authorizeUploadToken(
      db,
      fixture.user.id,
      upload.id,
      upload.blobPath,
    )
    const after = Date.now()

    expect(constraints).toMatchObject({
      allowedContentTypes: ["text/plain"],
      maximumSizeInBytes: upload.fileSize,
      addRandomSuffix: false,
      allowOverwrite: false,
    })
    expect(constraints.validUntil).toBeLessThanOrEqual(
      upload.expiresAt.getTime(),
    )
    expect(constraints.validUntil).toBeGreaterThanOrEqual(before)
    expect(constraints.validUntil).toBeLessThanOrEqual(after + 10 * 60 * 1000)
    expect(JSON.parse(constraints.tokenPayload)).toEqual({
      uploadId: upload.id,
    })
  })

  it("rejects wrong paths, expired sessions, and invalid metadata", async () => {
    const fixture = await createFixture("invalid-session")
    const upload = await stageUpload(fixture, "session.txt", "session")

    await expect(
      authorizeUploadToken(db, fixture.user.id, upload.id, "wrong/source.txt"),
    ).rejects.toMatchObject({ code: "DOCUMENT_UPLOAD_PATH_MISMATCH" })

    await db
      .update(schema.documentUploads)
      .set({ expiresAt: new Date(Date.now() - 60_000) })
      .where(eq(schema.documentUploads.id, upload.id))
    await expect(
      authorizeUploadToken(db, fixture.user.id, upload.id, upload.blobPath),
    ).rejects.toMatchObject({ code: "DOCUMENT_UPLOAD_EXPIRED" })

    await expect(
      createUploadSession(db, fixture.user.id, {
        workspaceId: fixture.workspace.id,
        projectId: fixture.project.id,
        knowledgeBaseId: fixture.knowledgeBase.id,
        originalName: "malware.exe",
        fileSize: 10,
      }),
    ).rejects.toBeInstanceOf(DocumentValidationError)
    await expect(
      createUploadSession(db, fixture.user.id, {
        workspaceId: fixture.workspace.id,
        projectId: fixture.project.id,
        knowledgeBaseId: fixture.knowledgeBase.id,
        originalName: "mismatch.txt",
        fileSize: 10,
        mimeType: "application/pdf",
      }),
    ).rejects.toMatchObject({ code: "DOCUMENT_MIME_NOT_ALLOWED" })
  })

  it("denies viewers and non-members while allowing members", async () => {
    const fixture = await createFixture("roles")
    const viewer = await addMember(fixture, "viewer", "viewer")
    const member = await addMember(fixture, "member", "member")
    const outsider = await createUser("outsider")
    const input = {
      workspaceId: fixture.workspace.id,
      projectId: fixture.project.id,
      knowledgeBaseId: fixture.knowledgeBase.id,
      originalName: "roles.txt",
      fileSize: 5,
    }

    await expect(
      createUploadSession(db, viewer.id, input),
    ).rejects.toBeInstanceOf(AuthorizationError)
    await expect(
      createUploadSession(db, outsider.id, input),
    ).rejects.toBeInstanceOf(AuthorizationError)
    await expect(
      createUploadSession(db, member.id, input),
    ).resolves.toMatchObject({ uploadedByUserId: member.id })
  })
})

describe("document finalization", () => {
  it("computes SHA-256 server-side and is idempotent", async () => {
    const fixture = await createFixture("complete")
    const content = "محتوای آزمایشی"
    const upload = await stageUpload(fixture, "complete.txt", content)

    const document = await finalizeUpload(db, upload.id, {
      url: upload.blobPath,
      pathname: upload.blobPath,
    })
    const repeated = await finalizeUpload(db, upload.id, {
      url: upload.blobPath,
      pathname: upload.blobPath,
    })

    expect(repeated.id).toBe(document.id)
    expect(document.sha256).toBe(
      createHash("sha256").update(content).digest("hex"),
    )
    expect(document.metadata).toEqual({ uploadId: upload.id })
    expect(await loadUpload(upload.id)).toMatchObject({ status: "completed" })

    const versions = await db
      .select()
      .from(schema.documentVersions)
      .where(eq(schema.documentVersions.documentId, document.id))
    expect(versions).toHaveLength(1)
    expect(versions[0]).toMatchObject({
      blobPath: upload.blobPath,
      sha256: document.sha256,
      status: "uploaded",
    })
  })

  it("detects duplicates under concurrency and removes the losing Blob", async () => {
    const fixture = await createFixture("duplicate")
    const first = await stageUpload(fixture, "first.txt", "same content")
    const second = await stageUpload(fixture, "second.txt", "same content")

    const results = await Promise.allSettled([
      finalizeUpload(db, first.id, {
        url: first.blobPath,
        pathname: first.blobPath,
      }),
      finalizeUpload(db, second.id, {
        url: second.blobPath,
        pathname: second.blobPath,
      }),
    ])

    expect(
      results.filter((result) => result.status === "fulfilled"),
    ).toHaveLength(1)
    const rejected = results.find((result) => result.status === "rejected")
    expect(rejected).toMatchObject({
      reason: { code: "DOCUMENT_DUPLICATE" },
    })

    const documents = await db
      .select({ id: schema.documents.id })
      .from(schema.documents)
      .where(eq(schema.documents.knowledgeBaseId, fixture.knowledgeBase.id))
    expect(documents).toHaveLength(1)
    expect(blobMock.blobs.size).toBe(1)
    const uploads = await db
      .select({ status: schema.documentUploads.status })
      .from(schema.documentUploads)
      .where(
        eq(schema.documentUploads.knowledgeBaseId, fixture.knowledgeBase.id),
      )
    expect(uploads.map((upload) => upload.status).sort()).toEqual([
      "completed",
      "failed",
    ])
  })

  it("allows identical content in different knowledge bases", async () => {
    const fixture = await createFixture("scoped-duplicate")
    const secondKnowledgeBase = await createKnowledgeBase(db, fixture.user.id, {
      workspaceId: fixture.workspace.id,
      projectId: fixture.project.id,
      name: "دوم",
    })
    const first = await stageUpload(fixture, "first.txt", "shared")
    const second = await createUploadSession(db, fixture.user.id, {
      workspaceId: fixture.workspace.id,
      projectId: fixture.project.id,
      knowledgeBaseId: secondKnowledgeBase.id,
      originalName: "second.txt",
      fileSize: 6,
    })
    blobMock.blobs.set(second.blobPath, {
      bytes: encoder.encode("shared"),
      contentType: "text/plain",
    })

    await expect(
      finalizeUpload(db, first.id, {
        url: first.blobPath,
        pathname: first.blobPath,
      }),
    ).resolves.toBeDefined()
    await expect(
      finalizeUpload(db, second.id, {
        url: second.blobPath,
        pathname: second.blobPath,
      }),
    ).resolves.toBeDefined()
  })

  it("cleans invalid files and marks the upload failed", async () => {
    const fixture = await createFixture("invalid-file")
    const upload = await stageUpload(
      fixture,
      "invalid.txt",
      new Uint8Array([0]),
    )

    await expect(
      finalizeUpload(db, upload.id, {
        url: upload.blobPath,
        pathname: upload.blobPath,
      }),
    ).rejects.toBeInstanceOf(DocumentValidationError)

    expect(blobMock.blobs.has(upload.blobPath)).toBe(false)
    expect(await loadUpload(upload.id)).toMatchObject({
      status: "failed",
      failureCode: "DOCUMENT_FILE_INVALID",
    })
  })

  it("cleans metadata mismatches without creating a document", async () => {
    const fixture = await createFixture("metadata")
    const upload = await stageUpload(fixture, "metadata.txt", "short")
    blobMock.blobs.set(upload.blobPath, {
      bytes: encoder.encode("different size"),
      contentType: upload.mimeType,
    })

    await expect(
      finalizeUpload(db, upload.id, {
        url: upload.blobPath,
        pathname: upload.blobPath,
      }),
    ).rejects.toBeInstanceOf(BlobStorageError)

    expect(blobMock.blobs.has(upload.blobPath)).toBe(false)
    expect(await loadUpload(upload.id)).toMatchObject({ status: "failed" })
  })

  it.each(["path", "expired", "deactivated"] as const)(
    "cleans the Blob when finalization stops on %s",
    async (reason) => {
      const fixture = await createFixture(reason)
      const upload = await stageUpload(fixture, `${reason}.txt`, "cleanup")

      if (reason === "expired") {
        await db
          .update(schema.documentUploads)
          .set({ expiresAt: new Date(Date.now() - 60_000) })
          .where(eq(schema.documentUploads.id, upload.id))
      }
      if (reason === "deactivated") {
        await db
          .update(schema.users)
          .set({ isActive: false })
          .where(eq(schema.users.id, fixture.user.id))
      }

      await expect(
        finalizeUpload(db, upload.id, {
          url: upload.blobPath,
          pathname: reason === "path" ? "wrong/source.txt" : upload.blobPath,
        }),
      ).rejects.toBeDefined()

      expect(blobMock.blobs.has(upload.blobPath)).toBe(false)
      expect(await loadUpload(upload.id)).toMatchObject({
        status: reason === "expired" ? "expired" : "failed",
      })
    },
  )

  it("never deletes a Blob whose real pathname belongs to another upload", async () => {
    const owner = await createFixture("url-owner")
    const victim = await createFixture("url-victim")
    const upload = await stageUpload(owner, "owner.txt", "owner")
    const otherUpload = await stageUpload(victim, "victim.txt", "victim")

    await expect(
      finalizeUpload(db, upload.id, {
        url: otherUpload.blobPath,
        pathname: upload.blobPath,
      }),
    ).rejects.toBeInstanceOf(BlobStorageError)

    expect(blobMock.blobs.has(otherUpload.blobPath)).toBe(true)
    expect(await loadUpload(upload.id)).toMatchObject({ status: "failed" })
  })

  it("blocks another user from completing an upload without deleting it", async () => {
    const fixture = await createFixture("owner-only")
    const outsider = await createUser("completion-outsider")
    const upload = await stageUpload(fixture, "owner.txt", "owner")

    await expect(
      completeUploadForUser(db, outsider.id, upload.id, {
        url: upload.blobPath,
        pathname: upload.blobPath,
      }),
    ).rejects.toMatchObject({ code: "TENANT_RESOURCE_NOT_FOUND" })
    expect(blobMock.blobs.has(upload.blobPath)).toBe(true)
  })
})

describe("document access and deletion", () => {
  it("allows viewers to download and blocks cross-tenant access", async () => {
    const fixture = await createFixture("download")
    const viewer = await addMember(fixture, "download-viewer", "viewer")
    const outsider = await createUser("download-outsider")
    const upload = await stageUpload(fixture, "download.txt", "download me")
    const document = await finalizeUpload(db, upload.id, {
      url: upload.blobPath,
      pathname: upload.blobPath,
    })

    const download = await downloadDocument(
      db,
      viewer.id,
      fixture.workspace.id,
      document.id,
    )
    expect(download.document.id).toBe(document.id)
    expect(await new Response(download.blob.stream).text()).toBe("download me")

    await expect(
      downloadDocument(db, outsider.id, fixture.workspace.id, document.id),
    ).rejects.toBeInstanceOf(AuthorizationError)
    await expect(
      getDocumentForUser(db, outsider.id, fixture.workspace.id, document.id),
    ).rejects.toBeInstanceOf(AuthorizationError)
    await expect(
      deleteDocument(db, outsider.id, fixture.workspace.id, document.id),
    ).rejects.toBeInstanceOf(AuthorizationError)
  })

  it("soft-deletes the document and versions before removing Blobs", async () => {
    const fixture = await createFixture("delete")
    const viewer = await addMember(fixture, "delete-viewer", "viewer")
    const upload = await stageUpload(fixture, "delete.txt", "delete me")
    const document = await finalizeUpload(db, upload.id, {
      url: upload.blobPath,
      pathname: upload.blobPath,
    })

    await expect(
      deleteDocument(db, viewer.id, fixture.workspace.id, document.id),
    ).rejects.toBeInstanceOf(AuthorizationError)

    const deleted = await deleteDocument(
      db,
      fixture.user.id,
      fixture.workspace.id,
      document.id,
    )
    expect(deleted).toMatchObject({ id: document.id, status: "deleted" })
    expect(blobMock.blobs.has(upload.blobPath)).toBe(false)

    const [stored] = await db
      .select()
      .from(schema.documents)
      .where(eq(schema.documents.id, document.id))
    expect(stored.deletedAt).not.toBeNull()
    const [version] = await db
      .select()
      .from(schema.documentVersions)
      .where(eq(schema.documentVersions.documentId, document.id))
    expect(version.status).toBe("deleted")
    await expect(
      getDocumentForUser(
        db,
        fixture.user.id,
        fixture.workspace.id,
        document.id,
      ),
    ).rejects.toMatchObject({ code: "TENANT_RESOURCE_NOT_FOUND" })
  })

  it("keeps logical deletion durable when Blob cleanup fails", async () => {
    const fixture = await createFixture("cleanup-pending")
    const upload = await stageUpload(fixture, "cleanup.txt", "cleanup")
    const document = await finalizeUpload(db, upload.id, {
      url: upload.blobPath,
      pathname: upload.blobPath,
    })
    blobMock.failDelete = true

    await expect(
      deleteDocument(db, fixture.user.id, fixture.workspace.id, document.id),
    ).resolves.toMatchObject({ status: "deleted" })

    const [stored] = await db
      .select()
      .from(schema.documents)
      .where(eq(schema.documents.id, document.id))
    expect(stored.deletedAt).not.toBeNull()
    expect(stored.metadata).toMatchObject({ blobCleanupPending: true })
    const [audit] = await db
      .select({ action: schema.auditLogs.action })
      .from(schema.auditLogs)
      .where(
        and(
          eq(schema.auditLogs.entityId, document.id),
          eq(schema.auditLogs.action, "document.delete.cleanup_pending"),
        ),
      )
    expect(audit).toBeDefined()
  })

  it("lists only the active tenant library", async () => {
    const fixture = await createFixture("library")
    const outsider = await createUser("library-outsider")
    const upload = await stageUpload(fixture, "library.txt", "library")
    await finalizeUpload(db, upload.id, {
      url: upload.blobPath,
      pathname: upload.blobPath,
    })

    const library = await listKnowledgeLibrary(
      db,
      fixture.user.id,
      fixture.workspace.id,
    )
    expect(library.projects.map((item) => item.id)).toEqual([
      fixture.project.id,
    ])
    expect(library.knowledgeBases.map((item) => item.id)).toEqual([
      fixture.knowledgeBase.id,
    ])
    expect(library.documents).toHaveLength(1)
    await expect(
      listKnowledgeLibrary(db, outsider.id, fixture.workspace.id),
    ).rejects.toBeInstanceOf(AuthorizationError)
  })
})

describe("document creation conflicts", () => {
  it("maps concurrent project and knowledge-base conflicts to stable errors", async () => {
    const fixture = await createFixture("conflicts")
    const projectResults = await Promise.allSettled([
      createProject(db, fixture.user.id, {
        workspaceId: fixture.workspace.id,
        name: "نام تکراری",
        slug: "same-slug",
      }),
      createProject(db, fixture.user.id, {
        workspaceId: fixture.workspace.id,
        name: "نام تکراری",
        slug: "same-slug",
      }),
    ])
    expect(
      projectResults.filter((result) => result.status === "fulfilled"),
    ).toHaveLength(1)
    expect(
      projectResults.find((result) => result.status === "rejected"),
    ).toMatchObject({
      reason: { code: "PROJECT_SLUG_TAKEN" },
    })

    const knowledgeBaseResults = await Promise.allSettled([
      createKnowledgeBase(db, fixture.user.id, {
        workspaceId: fixture.workspace.id,
        projectId: fixture.project.id,
        name: "پایهٔ تکراری",
      }),
      createKnowledgeBase(db, fixture.user.id, {
        workspaceId: fixture.workspace.id,
        projectId: fixture.project.id,
        name: "پایهٔ تکراری",
      }),
    ])
    expect(
      knowledgeBaseResults.filter((result) => result.status === "fulfilled"),
    ).toHaveLength(1)
    expect(
      knowledgeBaseResults.find((result) => result.status === "rejected"),
    ).toMatchObject({ reason: { code: "KNOWLEDGE_BASE_NAME_TAKEN" } })
  })
})
