import { randomBytes } from "node:crypto"
import { and, asc, eq, inArray, or, sql } from "drizzle-orm"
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
  createKnowledgeBase,
  createProject,
  createUploadSession,
  finalizeUpload,
} from "@/modules/documents/service"
import {
  listDocumentChunks,
  startDocumentIngestion,
} from "@/modules/documents/ingestion-service"
import { createWorkspace } from "@/modules/workspaces/service"
import { AuthorizationError } from "@/server/authorization/permissions"
import * as schema from "@/server/db/schema"

const blobMock = vi.hoisted(() => ({
  blobs: new Map<string, { bytes: Uint8Array; contentType: string }>(),
  getHook: null as null | (() => Promise<void>),
}))

vi.mock("@vercel/blob", () => ({
  head: vi.fn(async (url: string) => {
    const blob = blobMock.blobs.get(url)
    if (!blob) {
      const error = new Error("Blob not found")
      error.name = "BlobNotFoundError"
      throw error
    }
    return {
      url,
      pathname: url,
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
    const hook = blobMock.getHook
    if (hook) {
      blobMock.getHook = null
      await hook()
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
    blobMock.blobs.delete(url)
  }),
}))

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
  const id = `ingestion-test-${label}-${randomBytes(8).toString("hex")}`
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
    slug: `ingestion-${label}-${randomBytes(6).toString("hex")}`,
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

async function stageDocument(
  fixture: Fixture,
  originalName: string,
  content: string,
) {
  const bytes = encoder.encode(content)
  const upload = await createUploadSession(db, fixture.user.id, {
    workspaceId: fixture.workspace.id,
    projectId: fixture.project.id,
    knowledgeBaseId: fixture.knowledgeBase.id,
    originalName,
    fileSize: bytes.byteLength,
  })
  blobMock.blobs.set(upload.blobPath, {
    bytes,
    contentType: upload.mimeType,
  })
  return finalizeUpload(db, upload.id, {
    url: upload.blobPath,
    pathname: upload.blobPath,
  })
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

beforeAll(async () => {
  await db.execute(sql`select 1`)
  process.env.BLOB_READ_WRITE_TOKEN = "test-only-blob-token"
})

beforeEach(() => {
  blobMock.blobs.clear()
  blobMock.getHook = null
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

describe("document ingestion", () => {
  it("persists real chunks, job events, audit data, and idempotent results", async () => {
    const fixture = await createFixture("success")
    const content = [
      "این نخستین بند سند آزمایشی است.",
      Array.from(
        { length: 120 },
        (_, index) =>
          `جملهٔ آزمایشی شمارهٔ ${index + 1} برای ایجاد چند قطعهٔ واقعی.`,
      ).join(" "),
      "این آخرین بند برای بررسی قطعه‌بندی و ذخیره‌سازی واقعی است.",
    ].join("\n\n")
    const document = await stageDocument(fixture, "success.txt", content)

    const result = await startDocumentIngestion(
      db,
      fixture.user.id,
      fixture.workspace.id,
      document.id,
      "paragraph",
    )

    expect(result).toMatchObject({ alreadyCompleted: false })
    expect(result.document).toMatchObject({
      status: "indexed",
      chunkCount: result.chunkCount,
    })
    expect(result.chunkCount).toBeGreaterThan(0)

    const storedChunks = await db
      .select()
      .from(schema.chunks)
      .where(eq(schema.chunks.documentId, document.id))
      .orderBy(asc(schema.chunks.chunkIndex))

    expect(storedChunks).toHaveLength(result.chunkCount)
    expect(storedChunks[0]).toMatchObject({
      workspaceId: fixture.workspace.id,
      projectId: fixture.project.id,
      knowledgeBaseId: fixture.knowledgeBase.id,
      documentId: document.id,
      chunkIndex: 0,
      embeddingProfileId: null,
    })
    expect(storedChunks[0].contentHash).toHaveLength(64)
    expect(storedChunks[0].tokenCount).toBeGreaterThan(0)
    expect(storedChunks[0].metadata).toMatchObject({
      strategy: "paragraph",
      embeddingProfile: null,
    })

    const [job] = await db
      .select()
      .from(schema.ingestionJobs)
      .where(eq(schema.ingestionJobs.id, result.job.id))
    expect(job).toMatchObject({
      status: "completed",
      stage: "completed",
      progress: 100,
      attempt: 1,
    })

    const events = await db
      .select()
      .from(schema.ingestionJobEvents)
      .where(eq(schema.ingestionJobEvents.jobId, job.id))
    expect(events.map((event) => event.stage)).toEqual(
      expect.arrayContaining([
        "extracting",
        "extraction",
        "chunking",
        "persistence",
      ]),
    )

    const [audit] = await db
      .select()
      .from(schema.auditLogs)
      .where(
        and(
          eq(schema.auditLogs.action, "document.ingestion.complete"),
          eq(schema.auditLogs.entityId, document.id),
        ),
      )
    expect(audit).toMatchObject({ workspaceId: fixture.workspace.id })

    const repeated = await startDocumentIngestion(
      db,
      fixture.user.id,
      fixture.workspace.id,
      document.id,
      "paragraph",
    )
    expect(repeated.alreadyCompleted).toBe(true)
    const [repeatedJob] = await db
      .select()
      .from(schema.ingestionJobs)
      .where(eq(schema.ingestionJobs.id, job.id))
    expect(repeatedJob.attempt).toBe(1)

    const page = await listDocumentChunks(
      db,
      fixture.user.id,
      fixture.workspace.id,
      document.id,
      { limit: 1, offset: 1 },
    )
    expect(page.total).toBe(result.chunkCount)
    expect(page.chunks).toHaveLength(1)
    expect(page.chunks[0].chunkIndex).toBe(1)
  })

  it("links the newest active workspace embedding profile", async () => {
    const fixture = await createFixture("profile")
    const document = await stageDocument(
      fixture,
      "profile.txt",
      "این سند برای بررسی اتصال پروفایل embedding به قطعه‌های واقعی استفاده می‌شود.",
    )
    const [provider] = await db
      .insert(schema.providers)
      .values({
        workspaceId: fixture.workspace.id,
        name: "test-provider",
        driver: "custom",
        baseUrl: "https://example.com/v1",
        createdByUserId: fixture.user.id,
      })
      .returning()
    const [profile] = await db
      .insert(schema.embeddingProfiles)
      .values({
        workspaceId: fixture.workspace.id,
        providerId: provider.id,
        name: "test-embedding",
        model: "test-model",
        dimensions: 3,
        isActive: true,
      })
      .returning()

    await startDocumentIngestion(
      db,
      fixture.user.id,
      fixture.workspace.id,
      document.id,
      "recursive",
    )

    const [chunk] = await db
      .select()
      .from(schema.chunks)
      .where(eq(schema.chunks.documentId, document.id))
    expect(chunk.embeddingProfileId).toBe(profile.id)
    expect(chunk.metadata).toMatchObject({
      embeddingProfile: {
        id: profile.id,
        name: "test-embedding",
        model: "test-model",
        dimensions: 3,
      },
    })
  })

  it("records safe failure state for structurally invalid documents", async () => {
    const fixture = await createFixture("failure")
    const deeplyNested = `${"[".repeat(70)}0${"]".repeat(70)}`
    const document = await stageDocument(fixture, "deep.json", deeplyNested)

    await expect(
      startDocumentIngestion(
        db,
        fixture.user.id,
        fixture.workspace.id,
        document.id,
        "recursive",
      ),
    ).rejects.toMatchObject({ code: "DOCUMENT_STRUCTURE_TOO_DEEP" })

    const [failedDocument] = await db
      .select()
      .from(schema.documents)
      .where(eq(schema.documents.id, document.id))
    expect(failedDocument).toMatchObject({
      status: "failed",
      errorCode: "DOCUMENT_STRUCTURE_TOO_DEEP",
    })
    const [failedJob] = await db
      .select()
      .from(schema.ingestionJobs)
      .where(eq(schema.ingestionJobs.documentId, document.id))
    expect(failedJob).toMatchObject({
      status: "failed",
      stage: "failed",
      errorCode: "DOCUMENT_STRUCTURE_TOO_DEEP",
    })
  })

  it("enforces tenant scope and role permissions for ingestion and chunks", async () => {
    const fixture = await createFixture("authorization")
    const document = await stageDocument(
      fixture,
      "authorization.txt",
      "محتوای این سند فقط باید برای اعضای مجاز فضای کاری قابل مشاهده باشد.",
    )
    const viewer = await addMember(fixture, "viewer", "viewer")
    const outsider = await createUser("outsider")

    await expect(
      startDocumentIngestion(
        db,
        viewer.id,
        fixture.workspace.id,
        document.id,
        "recursive",
      ),
    ).rejects.toBeInstanceOf(AuthorizationError)
    await expect(
      listDocumentChunks(db, outsider.id, fixture.workspace.id, document.id, {
        limit: 10,
        offset: 0,
      }),
    ).rejects.toBeInstanceOf(AuthorizationError)

    await startDocumentIngestion(
      db,
      fixture.user.id,
      fixture.workspace.id,
      document.id,
      "recursive",
    )
    await expect(
      listDocumentChunks(db, viewer.id, fixture.workspace.id, document.id, {
        limit: 10,
        offset: 0,
      }),
    ).resolves.toMatchObject({ document: { id: document.id } })
    await expect(
      listDocumentChunks(db, outsider.id, fixture.workspace.id, document.id, {
        limit: 10,
        offset: 0,
      }),
    ).rejects.toBeInstanceOf(AuthorizationError)
  })

  it("reprocesses when the strategy changes and restores idempotency on return", async () => {
    const fixture = await createFixture("strategy-change")
    const document = await stageDocument(
      fixture,
      "strategy-change.txt",
      "این سند برای بررسی تغییر استراتژی و بازگشت به استراتژی قبلی استفاده می‌شود.",
    )

    const paragraph = await startDocumentIngestion(
      db,
      fixture.user.id,
      fixture.workspace.id,
      document.id,
      "paragraph",
    )
    const fixed = await startDocumentIngestion(
      db,
      fixture.user.id,
      fixture.workspace.id,
      document.id,
      "fixed",
    )
    expect(fixed.alreadyCompleted).toBe(false)

    const restored = await startDocumentIngestion(
      db,
      fixture.user.id,
      fixture.workspace.id,
      document.id,
      "paragraph",
    )
    expect(restored.alreadyCompleted).toBe(false)
    expect(restored.job.id).toBe(paragraph.job.id)
    expect(restored.job.attempt).toBe(2)

    const [chunk] = await db
      .select()
      .from(schema.chunks)
      .where(eq(schema.chunks.documentId, document.id))
    expect(chunk.metadata).toMatchObject({ strategy: "paragraph" })

    const repeated = await startDocumentIngestion(
      db,
      fixture.user.id,
      fixture.workspace.id,
      document.id,
      "paragraph",
    )
    expect(repeated.alreadyCompleted).toBe(true)
  })

  it("recovers stale jobs with a new attempt", async () => {
    const fixture = await createFixture("stale")
    const document = await stageDocument(
      fixture,
      "stale.txt",
      "این سند برای بررسی بازیابی job قدیمی و افزایش امن attempt استفاده می‌شود.",
    )
    const staleAt = new Date(Date.now() - 3 * 60 * 1000)
    const idempotencyKey = `ingestion:${document.id}:v${document.version}:recursive`
    const [staleJob] = await db
      .insert(schema.ingestionJobs)
      .values({
        workspaceId: fixture.workspace.id,
        projectId: fixture.project.id,
        knowledgeBaseId: fixture.knowledgeBase.id,
        documentId: document.id,
        type: "ingestion",
        status: "running",
        stage: "extracting",
        progress: 5,
        attempt: 1,
        idempotencyKey,
        startedAt: staleAt,
        createdAt: staleAt,
        updatedAt: staleAt,
      })
      .returning()
    await db
      .update(schema.documents)
      .set({ status: "processing" })
      .where(eq(schema.documents.id, document.id))

    const result = await startDocumentIngestion(
      db,
      fixture.user.id,
      fixture.workspace.id,
      document.id,
      "recursive",
    )

    expect(result.alreadyCompleted).toBe(false)
    expect(result.job.id).toBe(staleJob.id)
    expect(result.job.attempt).toBe(2)
    expect(result.job.status).toBe("completed")

    const events = await db
      .select()
      .from(schema.ingestionJobEvents)
      .where(eq(schema.ingestionJobEvents.jobId, staleJob.id))
    expect(events).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          stage: "failed",
          status: "failed",
          message: "DOCUMENT_INGESTION_TIMEOUT",
        }),
        expect.objectContaining({ stage: "extracting", status: "running" }),
      ]),
    )
  })

  it("fences a timed-out run after the same job is retried", async () => {
    const fixture = await createFixture("attempt-fence")
    const document = await stageDocument(
      fixture,
      "attempt-fence.txt",
      "این متن متعلق به اجرای قدیمی است و نباید نتیجهٔ نهایی را بازنویسی کند.",
    )
    let releaseFirstRead = () => {}
    let markFirstReadStarted = () => {}
    const firstReadStarted = new Promise<void>((resolve) => {
      markFirstReadStarted = resolve
    })
    const firstReadReleased = new Promise<void>((resolve) => {
      releaseFirstRead = resolve
    })
    blobMock.getHook = async () => {
      markFirstReadStarted()
      await firstReadReleased
    }

    const firstRun = startDocumentIngestion(
      db,
      fixture.user.id,
      fixture.workspace.id,
      document.id,
      "recursive",
    )
    await firstReadStarted

    const [runningJob] = await db
      .select()
      .from(schema.ingestionJobs)
      .where(eq(schema.ingestionJobs.documentId, document.id))
    await db
      .update(schema.ingestionJobs)
      .set({ updatedAt: new Date(Date.now() - 3 * 60 * 1000) })
      .where(eq(schema.ingestionJobs.id, runningJob.id))
    const replacementText =
      "این متن تازه متعلق به اجرای دوم است و باید به‌عنوان نتیجهٔ نهایی باقی بماند."
    blobMock.blobs.set(document.blobPath, {
      bytes: encoder.encode(replacementText),
      contentType: "text/plain",
    })

    const secondRun = await startDocumentIngestion(
      db,
      fixture.user.id,
      fixture.workspace.id,
      document.id,
      "recursive",
    )
    expect(secondRun.job.id).toBe(runningJob.id)
    expect(secondRun.job.attempt).toBe(2)

    const firstRunExpectation = expect(firstRun).rejects.toMatchObject({
      code: "DOCUMENT_INGESTION_TIMEOUT",
    })
    releaseFirstRead()
    await firstRunExpectation

    const storedChunks = await db
      .select()
      .from(schema.chunks)
      .where(eq(schema.chunks.documentId, document.id))
    expect(storedChunks).toHaveLength(1)
    expect(storedChunks[0].content).toBe(replacementText)
    const [finalJob] = await db
      .select()
      .from(schema.ingestionJobs)
      .where(eq(schema.ingestionJobs.id, runningJob.id))
    expect(finalJob).toMatchObject({ status: "completed", attempt: 2 })
  })

  it("allows only one concurrent ingestion run for different strategies", async () => {
    const fixture = await createFixture("cross-strategy-concurrency")
    const document = await stageDocument(
      fixture,
      "cross-strategy-concurrency.txt",
      "این سند برای بررسی اجرای هم‌زمان استراتژی‌های مختلف قطعه‌بندی استفاده می‌شود.",
    )

    const results = await Promise.allSettled([
      startDocumentIngestion(
        db,
        fixture.user.id,
        fixture.workspace.id,
        document.id,
        "fixed",
      ),
      startDocumentIngestion(
        db,
        fixture.user.id,
        fixture.workspace.id,
        document.id,
        "paragraph",
      ),
    ])

    expect(
      results.filter((result) => result.status === "fulfilled"),
    ).toHaveLength(1)
    const rejected = results.find((result) => result.status === "rejected")
    expect(rejected).toMatchObject({
      reason: { code: "DOCUMENT_INGESTION_IN_PROGRESS" },
    })
  })

  it("allows only one concurrent ingestion run for the same strategy", async () => {
    const fixture = await createFixture("concurrency")
    const document = await stageDocument(
      fixture,
      "concurrency.txt",
      "این سند برای بررسی اجرای هم‌زمان و idempotency فرایند پردازش اسناد است.",
    )

    const results = await Promise.allSettled([
      startDocumentIngestion(
        db,
        fixture.user.id,
        fixture.workspace.id,
        document.id,
        "recursive",
      ),
      startDocumentIngestion(
        db,
        fixture.user.id,
        fixture.workspace.id,
        document.id,
        "recursive",
      ),
    ])

    expect(
      results.filter((result) => result.status === "fulfilled"),
    ).toHaveLength(1)
    const rejected = results.find((result) => result.status === "rejected")
    expect(rejected).toMatchObject({
      reason: { code: "DOCUMENT_INGESTION_IN_PROGRESS" },
    })
  })
})
