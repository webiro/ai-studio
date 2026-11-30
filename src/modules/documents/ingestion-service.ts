import "server-only"

import {
  and,
  asc,
  count,
  desc,
  eq,
  inArray,
  isNull,
  ne,
  sql,
} from "drizzle-orm"
import type { Database } from "@/server/db/client"
import {
  auditLogs,
  chunks,
  documentVersions,
  documents,
  embeddingProfiles,
  ingestionJobEvents,
  ingestionJobs,
  type Document,
} from "@/server/db/schema"
import { assertWorkspacePermission } from "@/server/authorization/workspace-access"
import { BlobStorageError, readPrivateBlob } from "@/server/storage/vercel-blob"
import { MAX_DOCUMENT_BYTES, type DocumentExtension } from "./file-validation"
import { documentIdSchema } from "./schema"
import { DocumentIngestionError, DocumentParseError } from "./ingestion/errors"
import { ingestionMetadata, prepareIngestion } from "./ingestion/pipeline"
import type { ChunkStrategy } from "./ingestion/types"

const INGESTION_STALE_MS = 2 * 60 * 1000
const chunkStrategies: ChunkStrategy[] = [
  "fixed",
  "recursive",
  "paragraph",
  "heading-aware",
]

function currentIngestionStrategy(document: Document): ChunkStrategy | null {
  const ingestion = document.metadata?.ingestion
  if (
    typeof ingestion !== "object" ||
    ingestion === null ||
    Array.isArray(ingestion)
  ) {
    return null
  }
  const strategy = (ingestion as Record<string, unknown>).strategy
  return chunkStrategies.includes(strategy as ChunkStrategy)
    ? (strategy as ChunkStrategy)
    : null
}

async function readBlobBytes(blobPath: string) {
  const result = await readPrivateBlob(blobPath)
  const reader = result.stream.getReader()
  const values: Uint8Array[] = []
  let total = 0

  while (true) {
    const { done, value } = await reader.read()
    if (done) {
      break
    }
    total += value.byteLength
    if (total > MAX_DOCUMENT_BYTES) {
      await reader.cancel()
      throw new BlobStorageError("BLOB_METADATA_MISMATCH")
    }
    values.push(value)
  }

  const bytes = new Uint8Array(total)
  let offset = 0
  for (const value of values) {
    bytes.set(value, offset)
    offset += value.byteLength
  }
  return bytes
}

async function loadDocument(
  db: Database,
  userId: string,
  workspaceId: string,
  documentId: string,
  permission: "document:read" | "document:write",
) {
  documentIdSchema.parse(documentId)
  await assertWorkspacePermission(db, userId, workspaceId, permission)

  const [document] = await db
    .select()
    .from(documents)
    .where(
      and(
        eq(documents.id, documentId),
        eq(documents.workspaceId, workspaceId),
        isNull(documents.deletedAt),
      ),
    )
    .limit(1)

  if (!document) {
    throw new DocumentIngestionError("TENANT_RESOURCE_NOT_FOUND")
  }

  return document
}

function pageCountFromMetadata(metadata: Record<string, unknown>) {
  return typeof metadata.pageCount === "number" &&
    Number.isInteger(metadata.pageCount) &&
    metadata.pageCount >= 0
    ? metadata.pageCount
    : null
}

export async function startDocumentIngestion(
  db: Database,
  userId: string,
  workspaceId: string,
  documentId: string,
  strategy: ChunkStrategy = "recursive",
) {
  const loadedDocument = await loadDocument(
    db,
    userId,
    workspaceId,
    documentId,
    "document:write",
  )

  const claim = await db.transaction(async (tx) => {
    const [lockedDocument] = await tx
      .select()
      .from(documents)
      .where(
        and(
          eq(documents.id, loadedDocument.id),
          eq(documents.workspaceId, workspaceId),
          isNull(documents.deletedAt),
        ),
      )
      .limit(1)
      .for("update")

    if (!lockedDocument) {
      throw new DocumentIngestionError("TENANT_RESOURCE_NOT_FOUND")
    }

    const activeJobs = await tx
      .select()
      .from(ingestionJobs)
      .where(
        and(
          eq(ingestionJobs.documentId, lockedDocument.id),
          eq(ingestionJobs.workspaceId, workspaceId),
          inArray(ingestionJobs.status, ["queued", "running"]),
        ),
      )
      .orderBy(asc(ingestionJobs.createdAt))
      .for("update")

    const staleBefore = new Date(Date.now() - INGESTION_STALE_MS)
    const freshJob = activeJobs.find(
      (activeJob) => activeJob.updatedAt.getTime() >= staleBefore.getTime(),
    )
    if (freshJob) {
      throw new DocumentIngestionError("DOCUMENT_INGESTION_IN_PROGRESS")
    }

    for (const staleJob of activeJobs) {
      const failedAt = new Date()
      await tx
        .update(ingestionJobs)
        .set({
          status: "failed",
          stage: "failed",
          errorCode: "DOCUMENT_INGESTION_TIMEOUT",
          errorMessage: "DOCUMENT_INGESTION_TIMEOUT",
          completedAt: failedAt,
          updatedAt: failedAt,
        })
        .where(
          and(
            eq(ingestionJobs.id, staleJob.id),
            eq(ingestionJobs.workspaceId, workspaceId),
            eq(ingestionJobs.attempt, staleJob.attempt),
          ),
        )
      await tx.insert(ingestionJobEvents).values({
        workspaceId,
        jobId: staleJob.id,
        stage: "failed",
        status: "failed",
        message: "DOCUMENT_INGESTION_TIMEOUT",
      })
    }

    const idempotencyKey = `ingestion:${lockedDocument.id}:v${lockedDocument.version}:${strategy}`
    await tx
      .insert(ingestionJobs)
      .values({
        workspaceId,
        projectId: lockedDocument.projectId,
        knowledgeBaseId: lockedDocument.knowledgeBaseId,
        documentId: lockedDocument.id,
        type: "ingestion",
        status: "queued",
        idempotencyKey,
        payload: { strategy },
      })
      .onConflictDoNothing()

    const [existingJob] = await tx
      .select()
      .from(ingestionJobs)
      .where(
        and(
          eq(ingestionJobs.workspaceId, workspaceId),
          eq(ingestionJobs.idempotencyKey, idempotencyKey),
        ),
      )
      .limit(1)

    if (!existingJob) {
      throw new DocumentIngestionError("DOCUMENT_INGESTION_FAILED")
    }

    if (
      activeJobs.length === 0 &&
      existingJob.status === "completed" &&
      lockedDocument.status === "indexed" &&
      lockedDocument.chunkCount !== null &&
      currentIngestionStrategy(lockedDocument) === strategy
    ) {
      return {
        alreadyCompleted: true as const,
        document: lockedDocument,
        job: existingJob,
        chunkCount: lockedDocument.chunkCount,
      }
    }

    const [job] = await tx
      .update(ingestionJobs)
      .set({
        status: "running",
        stage: "extracting",
        progress: 5,
        attempt: sql`${ingestionJobs.attempt} + 1`,
        startedAt: new Date(),
        completedAt: null,
        errorCode: null,
        errorMessage: null,
        updatedAt: new Date(),
      })
      .where(
        and(
          eq(ingestionJobs.id, existingJob.id),
          ne(ingestionJobs.status, "running"),
        ),
      )
      .returning()

    if (!job) {
      throw new DocumentIngestionError("DOCUMENT_INGESTION_IN_PROGRESS")
    }

    await tx
      .update(documents)
      .set({
        status: "processing",
        errorCode: null,
        errorMessage: null,
        updatedAt: new Date(),
      })
      .where(
        and(
          eq(documents.id, lockedDocument.id),
          eq(documents.workspaceId, workspaceId),
          isNull(documents.deletedAt),
        ),
      )

    await tx.insert(ingestionJobEvents).values({
      workspaceId,
      jobId: job.id,
      stage: "extracting",
      status: "running",
      metadata: { strategy },
    })

    return { alreadyCompleted: false as const, document: lockedDocument, job }
  })

  if (claim.alreadyCompleted) {
    return {
      document: claim.document,
      job: claim.job,
      chunkCount: claim.chunkCount,
      alreadyCompleted: true,
    }
  }

  const document = claim.document
  const job = claim.job

  try {
    const bytes = await readBlobBytes(document.blobPath)
    const prepared = await prepareIngestion(
      document.extension as DocumentExtension,
      bytes,
      strategy,
    )

    await db
      .update(ingestionJobs)
      .set({ stage: "chunking", progress: 55, updatedAt: new Date() })
      .where(
        and(
          eq(ingestionJobs.id, job.id),
          eq(ingestionJobs.workspaceId, workspaceId),
          eq(ingestionJobs.status, "running"),
          eq(ingestionJobs.attempt, job.attempt),
        ),
      )

    const [embeddingProfile] = await db
      .select({
        id: embeddingProfiles.id,
        name: embeddingProfiles.name,
        model: embeddingProfiles.model,
        version: embeddingProfiles.version,
        dimensions: embeddingProfiles.dimensions,
      })
      .from(embeddingProfiles)
      .where(
        and(
          eq(embeddingProfiles.workspaceId, workspaceId),
          eq(embeddingProfiles.isActive, true),
        ),
      )
      .orderBy(desc(embeddingProfiles.createdAt))
      .limit(1)

    await db
      .update(ingestionJobs)
      .set({ stage: "persisting", progress: 75, updatedAt: new Date() })
      .where(
        and(
          eq(ingestionJobs.id, job.id),
          eq(ingestionJobs.workspaceId, workspaceId),
          eq(ingestionJobs.status, "running"),
          eq(ingestionJobs.attempt, job.attempt),
        ),
      )

    const result = await db.transaction(async (tx) => {
      const [lockedDocument] = await tx
        .select()
        .from(documents)
        .where(
          and(
            eq(documents.id, document.id),
            eq(documents.workspaceId, workspaceId),
            isNull(documents.deletedAt),
          ),
        )
        .limit(1)
        .for("update")

      if (!lockedDocument) {
        throw new DocumentIngestionError("TENANT_RESOURCE_NOT_FOUND")
      }

      const [currentJob] = await tx
        .select()
        .from(ingestionJobs)
        .where(
          and(
            eq(ingestionJobs.id, job.id),
            eq(ingestionJobs.workspaceId, workspaceId),
            eq(ingestionJobs.attempt, job.attempt),
          ),
        )
        .limit(1)
        .for("update")
      if (!currentJob || currentJob.status !== "running") {
        throw new DocumentIngestionError("DOCUMENT_INGESTION_TIMEOUT")
      }

      const [version] = await tx
        .select()
        .from(documentVersions)
        .where(
          and(
            eq(documentVersions.documentId, document.id),
            eq(documentVersions.version, document.version),
            eq(documentVersions.workspaceId, workspaceId),
          ),
        )
        .limit(1)
        .for("update")

      if (!version) {
        throw new DocumentIngestionError("DOCUMENT_VERSION_NOT_FOUND")
      }

      await tx
        .delete(chunks)
        .where(
          and(
            eq(chunks.documentVersionId, version.id),
            eq(chunks.workspaceId, workspaceId),
          ),
        )

      for (let offset = 0; offset < prepared.chunks.length; offset += 250) {
        const batch = prepared.chunks.slice(offset, offset + 250)
        await tx.insert(chunks).values(
          batch.map((chunk, batchIndex) => ({
            workspaceId,
            projectId: document.projectId,
            knowledgeBaseId: document.knowledgeBaseId,
            documentId: document.id,
            documentVersionId: version.id,
            chunkIndex: offset + batchIndex,
            content: chunk.content,
            contentHash: chunk.contentHash,
            tokenCount: chunk.tokenCount,
            embeddingProfileId: embeddingProfile?.id ?? null,
            metadata: {
              ...chunk.metadata,
              embeddingProfile: embeddingProfile
                ? {
                    id: embeddingProfile.id,
                    name: embeddingProfile.name,
                    model: embeddingProfile.model,
                    version: embeddingProfile.version,
                    dimensions: embeddingProfile.dimensions,
                  }
                : null,
            },
          })),
        )
      }

      const metadata = {
        ...(lockedDocument.metadata ?? {}),
        ingestion: {
          ...ingestionMetadata(prepared),
          strategy,
          embeddingProfileId: embeddingProfile?.id ?? null,
        },
      }
      const pageCount = pageCountFromMetadata(prepared.parsed.metadata)
      const completedAt = new Date()

      const [updatedDocument] = await tx
        .update(documents)
        .set({
          status: "indexed",
          pageCount,
          chunkCount: prepared.chunks.length,
          errorCode: null,
          errorMessage: null,
          metadata,
          updatedAt: completedAt,
        })
        .where(
          and(
            eq(documents.id, document.id),
            eq(documents.workspaceId, workspaceId),
            isNull(documents.deletedAt),
          ),
        )
        .returning()

      await tx
        .update(documentVersions)
        .set({ status: "indexed" })
        .where(
          and(
            eq(documentVersions.id, version.id),
            eq(documentVersions.workspaceId, workspaceId),
          ),
        )

      const [completedJob] = await tx
        .update(ingestionJobs)
        .set({
          status: "completed",
          stage: "completed",
          progress: 100,
          completedAt,
          updatedAt: completedAt,
          payload: {
            strategy,
            embeddingProfileId: embeddingProfile?.id ?? null,
            chunkCount: prepared.chunks.length,
            pageCount,
          },
        })
        .where(
          and(
            eq(ingestionJobs.id, job.id),
            eq(ingestionJobs.workspaceId, workspaceId),
            eq(ingestionJobs.status, "running"),
            eq(ingestionJobs.attempt, job.attempt),
          ),
        )
        .returning()

      if (!completedJob) {
        throw new DocumentIngestionError("DOCUMENT_INGESTION_TIMEOUT")
      }

      await tx.insert(ingestionJobEvents).values([
        {
          workspaceId,
          jobId: job.id,
          stage: "extraction",
          status: "completed",
          metadata: {
            pageCount,
            blockCount: prepared.parsed.blocks.length,
          },
        },
        {
          workspaceId,
          jobId: job.id,
          stage: "chunking",
          status: "completed",
          metadata: {
            strategy,
            chunkCount: prepared.chunks.length,
          },
        },
        {
          workspaceId,
          jobId: job.id,
          stage: "persistence",
          status: "completed",
          metadata: { chunkCount: prepared.chunks.length },
        },
      ])

      await tx.insert(auditLogs).values({
        workspaceId,
        userId,
        action: "document.ingestion.complete",
        entityType: "document",
        entityId: document.id,
        context: {
          jobId: job.id,
          strategy,
          chunkCount: prepared.chunks.length,
          embeddingProfileId: embeddingProfile?.id ?? null,
        },
      })

      return {
        document: updatedDocument,
        job: completedJob,
        chunkCount: prepared.chunks.length,
        alreadyCompleted: false,
      }
    })

    return result
  } catch (error) {
    const code =
      error instanceof DocumentParseError
        ? error.code
        : error instanceof DocumentIngestionError
          ? error.code
          : error instanceof BlobStorageError
            ? error.code
            : "DOCUMENT_INGESTION_FAILED"

    await db.transaction(async (tx) => {
      const [failedJob] = await tx
        .update(ingestionJobs)
        .set({
          status: "failed",
          stage: "failed",
          errorCode: code,
          errorMessage: code,
          completedAt: new Date(),
          updatedAt: new Date(),
        })
        .where(
          and(
            eq(ingestionJobs.id, job.id),
            eq(ingestionJobs.workspaceId, workspaceId),
            eq(ingestionJobs.status, "running"),
            eq(ingestionJobs.attempt, job.attempt),
          ),
        )
        .returning({ id: ingestionJobs.id })

      if (!failedJob) {
        return
      }

      await tx
        .update(documents)
        .set({
          status: "failed",
          errorCode: code,
          errorMessage: code,
          updatedAt: new Date(),
        })
        .where(
          and(
            eq(documents.id, document.id),
            eq(documents.workspaceId, workspaceId),
            isNull(documents.deletedAt),
          ),
        )

      await tx
        .update(documentVersions)
        .set({ status: "failed" })
        .where(
          and(
            eq(documentVersions.documentId, document.id),
            eq(documentVersions.version, document.version),
            eq(documentVersions.workspaceId, workspaceId),
          ),
        )

      await tx.insert(ingestionJobEvents).values({
        workspaceId,
        jobId: job.id,
        stage: "failed",
        status: "failed",
        message: code,
      })
    })

    throw new DocumentIngestionError(code)
  }
}

export async function listDocumentChunks(
  db: Database,
  userId: string,
  workspaceId: string,
  documentId: string,
  options: { limit: number; offset: number },
) {
  const document = await loadDocument(
    db,
    userId,
    workspaceId,
    documentId,
    "document:read",
  )

  const [version] = await db
    .select({ id: documentVersions.id })
    .from(documentVersions)
    .where(
      and(
        eq(documentVersions.documentId, document.id),
        eq(documentVersions.version, document.version),
        eq(documentVersions.workspaceId, workspaceId),
      ),
    )
    .limit(1)

  const [chunkRows, jobRows, totalRows] = await Promise.all([
    version
      ? db
          .select({
            id: chunks.id,
            chunkIndex: chunks.chunkIndex,
            content: chunks.content,
            contentHash: chunks.contentHash,
            tokenCount: chunks.tokenCount,
            embeddingProfileId: chunks.embeddingProfileId,
            metadata: chunks.metadata,
          })
          .from(chunks)
          .where(
            and(
              eq(chunks.documentVersionId, version.id),
              eq(chunks.workspaceId, workspaceId),
            ),
          )
          .orderBy(asc(chunks.chunkIndex))
          .limit(options.limit)
          .offset(options.offset)
      : Promise.resolve([]),
    db
      .select()
      .from(ingestionJobs)
      .where(
        and(
          eq(ingestionJobs.documentId, document.id),
          eq(ingestionJobs.workspaceId, workspaceId),
        ),
      )
      .orderBy(desc(ingestionJobs.updatedAt), desc(ingestionJobs.createdAt))
      .limit(1),
    version
      ? db
          .select({ value: count() })
          .from(chunks)
          .where(
            and(
              eq(chunks.documentVersionId, version.id),
              eq(chunks.workspaceId, workspaceId),
            ),
          )
      : Promise.resolve([{ value: 0 }]),
  ])

  return {
    document: {
      id: document.id,
      originalName: document.originalName,
      status: document.status,
      version: document.version,
      pageCount: document.pageCount,
      chunkCount: document.chunkCount,
      errorCode: document.errorCode,
    },
    job: jobRows[0] ?? null,
    chunks: chunkRows,
    total: totalRows[0]?.value ?? 0,
  }
}

export type IngestionDocument = Document
