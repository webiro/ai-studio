import "server-only"

import { randomBytes, randomUUID } from "node:crypto"
import { and, asc, desc, eq, isNull, sql } from "drizzle-orm"
import type { Database } from "@/server/db/client"
import {
  auditLogs,
  documentUploads,
  documentVersions,
  documents,
  knowledgeBases,
  projects,
  type Document,
  type DocumentUpload,
} from "@/server/db/schema"
import { assertWorkspacePermission } from "@/server/authorization/workspace-access"
import {
  resolveDocumentMetadata,
  type DocumentExtension,
} from "./file-validation"
import {
  createKnowledgeBaseSchema,
  createProjectSchema,
  createUploadSchema,
  documentIdSchema,
  type CreateKnowledgeBaseInput,
  type CreateProjectInput,
  type CreateUploadInput,
} from "./schema"
import {
  deletePrivateBlob,
  headPrivateBlob,
  inspectPrivateDocument,
  isBlobStorageConfigured,
  readPrivateBlob,
} from "@/server/storage/vercel-blob"

export class DocumentError extends Error {
  constructor(readonly code: string) {
    super(code)
    this.name = "DocumentError"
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
    : `project-${randomBytes(6).toString("hex")}`
}

async function requireProject(
  db: Database,
  userId: string,
  workspaceId: string,
  projectId: string,
) {
  await assertWorkspacePermission(db, userId, workspaceId, "project:write")

  const [project] = await db
    .select({ id: projects.id })
    .from(projects)
    .where(
      and(
        eq(projects.id, projectId),
        eq(projects.workspaceId, workspaceId),
        isNull(projects.deletedAt),
      ),
    )
    .limit(1)

  if (!project) {
    throw new DocumentError("TENANT_RESOURCE_NOT_FOUND")
  }

  return project
}

export async function listKnowledgeLibrary(
  db: Database,
  userId: string,
  workspaceId: string,
) {
  await assertWorkspacePermission(db, userId, workspaceId, "project:read")

  const [projectRows, knowledgeBaseRows, documentRows] = await Promise.all([
    db
      .select()
      .from(projects)
      .where(
        and(eq(projects.workspaceId, workspaceId), isNull(projects.deletedAt)),
      )
      .orderBy(asc(projects.createdAt)),
    db
      .select({
        id: knowledgeBases.id,
        workspaceId: knowledgeBases.workspaceId,
        projectId: knowledgeBases.projectId,
        name: knowledgeBases.name,
        description: knowledgeBases.description,
        language: knowledgeBases.language,
        createdAt: knowledgeBases.createdAt,
      })
      .from(knowledgeBases)
      .innerJoin(projects, eq(projects.id, knowledgeBases.projectId))
      .where(
        and(
          eq(knowledgeBases.workspaceId, workspaceId),
          isNull(knowledgeBases.deletedAt),
          isNull(projects.deletedAt),
        ),
      )
      .orderBy(asc(knowledgeBases.createdAt)),
    db
      .select({
        id: documents.id,
        workspaceId: documents.workspaceId,
        projectId: documents.projectId,
        knowledgeBaseId: documents.knowledgeBaseId,
        originalName: documents.originalName,
        mimeType: documents.mimeType,
        extension: documents.extension,
        fileSize: documents.fileSize,
        sha256: documents.sha256,
        status: documents.status,
        version: documents.version,
        pageCount: documents.pageCount,
        chunkCount: documents.chunkCount,
        errorCode: documents.errorCode,
        errorMessage: documents.errorMessage,
        createdAt: documents.createdAt,
        updatedAt: documents.updatedAt,
      })
      .from(documents)
      .innerJoin(
        knowledgeBases,
        eq(knowledgeBases.id, documents.knowledgeBaseId),
      )
      .innerJoin(projects, eq(projects.id, documents.projectId))
      .where(
        and(
          eq(documents.workspaceId, workspaceId),
          isNull(documents.deletedAt),
          isNull(knowledgeBases.deletedAt),
          isNull(projects.deletedAt),
        ),
      )
      .orderBy(desc(documents.createdAt)),
  ])

  return {
    projects: projectRows,
    knowledgeBases: knowledgeBaseRows,
    documents: documentRows,
  }
}

export async function createProject(
  db: Database,
  userId: string,
  input: CreateProjectInput,
) {
  await assertWorkspacePermission(
    db,
    userId,
    input.workspaceId,
    "project:write",
  )
  const data = createProjectSchema.parse(input)
  const slug = data.slug ?? slugify(data.name)

  return db.transaction(async (tx) => {
    const [project] = await tx
      .insert(projects)
      .values({
        workspaceId: data.workspaceId,
        name: data.name,
        slug,
        description: data.description,
        createdByUserId: userId,
      })
      .onConflictDoNothing({
        target: [projects.workspaceId, projects.slug],
      })
      .returning()

    if (!project) {
      throw new DocumentError("PROJECT_SLUG_TAKEN")
    }

    await tx.insert(auditLogs).values({
      workspaceId: data.workspaceId,
      userId,
      action: "project.create",
      entityType: "project",
      entityId: project.id,
    })

    return project
  })
}

export async function createKnowledgeBase(
  db: Database,
  userId: string,
  input: CreateKnowledgeBaseInput,
) {
  const data = createKnowledgeBaseSchema.parse(input)
  await requireProject(db, userId, data.workspaceId, data.projectId)

  return db.transaction(async (tx) => {
    const [knowledgeBase] = await tx
      .insert(knowledgeBases)
      .values({
        workspaceId: data.workspaceId,
        projectId: data.projectId,
        name: data.name,
        description: data.description,
        language: data.language,
        createdByUserId: userId,
      })
      .onConflictDoNothing({
        target: [knowledgeBases.projectId, knowledgeBases.name],
      })
      .returning()

    if (!knowledgeBase) {
      throw new DocumentError("KNOWLEDGE_BASE_NAME_TAKEN")
    }

    await tx.insert(auditLogs).values({
      workspaceId: data.workspaceId,
      userId,
      action: "knowledge_base.create",
      entityType: "knowledge_base",
      entityId: knowledgeBase.id,
      context: { projectId: data.projectId },
    })

    return knowledgeBase
  })
}

export async function createUploadSession(
  db: Database,
  userId: string,
  input: CreateUploadInput,
) {
  await assertWorkspacePermission(
    db,
    userId,
    input.workspaceId,
    "document:write",
  )
  const data = createUploadSchema.parse(input)
  const metadata = resolveDocumentMetadata(data)

  if (!isBlobStorageConfigured()) {
    throw new DocumentError("BLOB_NOT_CONFIGURED")
  }

  const [knowledgeBase] = await db
    .select({ id: knowledgeBases.id })
    .from(knowledgeBases)
    .innerJoin(projects, eq(projects.id, knowledgeBases.projectId))
    .where(
      and(
        eq(knowledgeBases.id, data.knowledgeBaseId),
        eq(knowledgeBases.workspaceId, data.workspaceId),
        eq(knowledgeBases.projectId, data.projectId),
        eq(projects.workspaceId, data.workspaceId),
        isNull(knowledgeBases.deletedAt),
        isNull(projects.deletedAt),
      ),
    )
    .limit(1)

  if (!knowledgeBase) {
    throw new DocumentError("TENANT_RESOURCE_NOT_FOUND")
  }

  const id = randomUUID()
  const blobPath = `workspaces/${data.workspaceId}/projects/${data.projectId}/knowledge-bases/${data.knowledgeBaseId}/${id}/source.${metadata.extension}`
  const expiresAt = new Date(Date.now() + 30 * 60 * 1000)

  const [upload] = await db
    .insert(documentUploads)
    .values({
      id,
      workspaceId: data.workspaceId,
      projectId: data.projectId,
      knowledgeBaseId: data.knowledgeBaseId,
      uploadedByUserId: userId,
      originalName: metadata.originalName,
      blobPath,
      mimeType: metadata.mimeType,
      extension: metadata.extension,
      fileSize: metadata.fileSize,
      expiresAt,
    })
    .returning()

  await db.insert(auditLogs).values({
    workspaceId: data.workspaceId,
    userId,
    action: "document.upload.create",
    entityType: "document_upload",
    entityId: upload.id,
    context: {
      projectId: data.projectId,
      knowledgeBaseId: data.knowledgeBaseId,
      fileSize: data.fileSize,
    },
  })

  return upload
}

async function loadUploadForUser(
  db: Database,
  userId: string,
  uploadId: string,
) {
  documentIdSchema.parse(uploadId)

  const [upload] = await db
    .select()
    .from(documentUploads)
    .where(eq(documentUploads.id, uploadId))
    .limit(1)

  if (!upload || upload.uploadedByUserId !== userId) {
    throw new DocumentError("TENANT_RESOURCE_NOT_FOUND")
  }

  await assertWorkspacePermission(
    db,
    userId,
    upload.workspaceId,
    "document:write",
  )
  return upload
}

export async function authorizeUploadToken(
  db: Database,
  userId: string,
  uploadId: string,
  pathname: string,
) {
  const upload = await loadUploadForUser(db, userId, uploadId)

  if (upload.status !== "pending" || upload.expiresAt.getTime() <= Date.now()) {
    throw new DocumentError("DOCUMENT_UPLOAD_EXPIRED")
  }

  if (upload.blobPath !== pathname) {
    throw new DocumentError("DOCUMENT_UPLOAD_PATH_MISMATCH")
  }

  return {
    allowedContentTypes: [upload.mimeType],
    maximumSizeInBytes: upload.fileSize,
    addRandomSuffix: false,
    allowOverwrite: false,
    validUntil: Math.min(
      upload.expiresAt.getTime(),
      Date.now() + 10 * 60 * 1000,
    ),
    tokenPayload: JSON.stringify({ uploadId: upload.id }),
  }
}

async function findDocumentByBlobPath(
  db: Database,
  workspaceId: string,
  blobPath: string,
) {
  const [document] = await db
    .select()
    .from(documents)
    .where(
      and(
        eq(documents.workspaceId, workspaceId),
        eq(documents.blobPath, blobPath),
        isNull(documents.deletedAt),
      ),
    )
    .limit(1)

  return document ?? null
}

async function markUploadFailed(
  db: Database,
  uploadId: string,
  code: string,
  status: "failed" | "expired" = "failed",
) {
  await db
    .update(documentUploads)
    .set({ status, failureCode: code })
    .where(
      and(
        eq(documentUploads.id, uploadId),
        eq(documentUploads.status, "pending"),
      ),
    )
}

async function discardUploadedBlob(
  db: Database,
  uploadId: string,
  blob: { url: string; pathname: string },
  expectedPathname: string,
  code: string,
  status: "failed" | "expired" = "failed",
) {
  try {
    const metadata = await headPrivateBlob(blob.url)
    if (metadata.pathname === expectedPathname) {
      await deletePrivateBlob(blob.url)
    }
  } catch {
    // The Blob may already be gone or the URL may not belong to this upload.
  }
  await markUploadFailed(db, uploadId, code, status)
}

export async function finalizeUpload(
  db: Database,
  uploadId: string,
  blob: { url: string; pathname: string },
) {
  documentIdSchema.parse(uploadId)
  const [upload] = await db
    .select()
    .from(documentUploads)
    .where(eq(documentUploads.id, uploadId))
    .limit(1)

  if (!upload) {
    throw new DocumentError("TENANT_RESOURCE_NOT_FOUND")
  }

  if (upload.status === "completed") {
    await assertWorkspacePermission(
      db,
      upload.uploadedByUserId,
      upload.workspaceId,
      "document:write",
    )
    const document = await findDocumentByBlobPath(
      db,
      upload.workspaceId,
      upload.blobPath,
    )
    if (!document) {
      throw new DocumentError("DOCUMENT_UPLOAD_INCONSISTENT")
    }
    return document
  }

  try {
    await assertWorkspacePermission(
      db,
      upload.uploadedByUserId,
      upload.workspaceId,
      "document:write",
    )
  } catch (error) {
    if (upload.status === "pending") {
      await discardUploadedBlob(
        db,
        upload.id,
        blob,
        upload.blobPath,
        "DOCUMENT_UPLOAD_UNAUTHORIZED",
      )
    }
    throw error
  }

  if (
    upload.status === "expired" ||
    (upload.status === "pending" && upload.expiresAt.getTime() <= Date.now())
  ) {
    await discardUploadedBlob(
      db,
      upload.id,
      blob,
      upload.blobPath,
      "DOCUMENT_UPLOAD_EXPIRED",
      "expired",
    )
    throw new DocumentError("DOCUMENT_UPLOAD_EXPIRED")
  }

  if (upload.status !== "pending") {
    throw new DocumentError("DOCUMENT_UPLOAD_INCONSISTENT")
  }

  if (blob.pathname !== upload.blobPath) {
    await discardUploadedBlob(
      db,
      upload.id,
      blob,
      upload.blobPath,
      "DOCUMENT_UPLOAD_PATH_MISMATCH",
    )
    throw new DocumentError("DOCUMENT_UPLOAD_PATH_MISMATCH")
  }

  let inspection: Awaited<ReturnType<typeof inspectPrivateDocument>>
  try {
    inspection = await inspectPrivateDocument(blob.url, {
      pathname: upload.blobPath,
      mimeType: upload.mimeType,
      fileSize: upload.fileSize,
      extension: upload.extension as DocumentExtension,
    })
  } catch (error) {
    await discardUploadedBlob(
      db,
      upload.id,
      blob,
      upload.blobPath,
      "DOCUMENT_FILE_INVALID",
    )
    throw error
  }

  try {
    return await db.transaction(async (tx) => {
      const [locked] = await tx
        .select()
        .from(documentUploads)
        .where(eq(documentUploads.id, uploadId))
        .limit(1)
        .for("update")

      if (!locked) {
        throw new DocumentError("TENANT_RESOURCE_NOT_FOUND")
      }

      if (locked.status === "completed") {
        const [document] = await tx
          .select()
          .from(documents)
          .where(
            and(
              eq(documents.workspaceId, locked.workspaceId),
              eq(documents.blobPath, locked.blobPath),
              isNull(documents.deletedAt),
            ),
          )
          .limit(1)
        if (!document) {
          throw new DocumentError("DOCUMENT_UPLOAD_INCONSISTENT")
        }
        return document
      }

      if (
        locked.status !== "pending" ||
        locked.expiresAt.getTime() <= Date.now()
      ) {
        throw new DocumentError("DOCUMENT_UPLOAD_EXPIRED")
      }

      await tx.execute(
        sql`select pg_advisory_xact_lock(hashtextextended(${`${locked.workspaceId}:${locked.knowledgeBaseId}:${inspection.sha256}`}, 0))`,
      )

      const [duplicate] = await tx
        .select({ id: documents.id })
        .from(documents)
        .where(
          and(
            eq(documents.workspaceId, locked.workspaceId),
            eq(documents.knowledgeBaseId, locked.knowledgeBaseId),
            eq(documents.sha256, inspection.sha256),
            isNull(documents.deletedAt),
          ),
        )
        .limit(1)

      if (duplicate) {
        throw new DocumentError("DOCUMENT_DUPLICATE")
      }

      const [document] = await tx
        .insert(documents)
        .values({
          workspaceId: locked.workspaceId,
          projectId: locked.projectId,
          knowledgeBaseId: locked.knowledgeBaseId,
          uploadedByUserId: locked.uploadedByUserId,
          originalName: locked.originalName,
          blobPath: locked.blobPath,
          mimeType: inspection.contentType,
          extension: locked.extension,
          fileSize: inspection.size,
          sha256: inspection.sha256,
          status: "uploaded",
          version: 1,
          metadata: { uploadId: locked.id },
        })
        .returning()

      await tx.insert(documentVersions).values({
        workspaceId: locked.workspaceId,
        documentId: document.id,
        version: 1,
        blobPath: locked.blobPath,
        sha256: inspection.sha256,
        fileSize: inspection.size,
        status: "uploaded",
      })

      await tx
        .update(documentUploads)
        .set({ status: "completed", completedAt: new Date() })
        .where(eq(documentUploads.id, locked.id))

      await tx.insert(auditLogs).values({
        workspaceId: locked.workspaceId,
        userId: locked.uploadedByUserId,
        action: "document.upload.complete",
        entityType: "document",
        entityId: document.id,
        context: {
          uploadId: locked.id,
          knowledgeBaseId: locked.knowledgeBaseId,
          fileSize: inspection.size,
        },
      })

      return document
    })
  } catch (error) {
    if (error instanceof DocumentError && error.code === "DOCUMENT_DUPLICATE") {
      await discardUploadedBlob(db, uploadId, blob, upload.blobPath, error.code)
    }
    throw error
  }
}

export async function completeUploadForUser(
  db: Database,
  userId: string,
  uploadId: string,
  blob: { url: string; pathname: string },
) {
  documentIdSchema.parse(uploadId)
  const [upload] = await db
    .select({ uploadedByUserId: documentUploads.uploadedByUserId })
    .from(documentUploads)
    .where(eq(documentUploads.id, uploadId))
    .limit(1)

  if (!upload || upload.uploadedByUserId !== userId) {
    throw new DocumentError("TENANT_RESOURCE_NOT_FOUND")
  }

  return finalizeUpload(db, uploadId, blob)
}

export async function getDocumentForUser(
  db: Database,
  userId: string,
  workspaceId: string,
  documentId: string,
) {
  documentIdSchema.parse(documentId)
  await assertWorkspacePermission(db, userId, workspaceId, "document:read")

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
    throw new DocumentError("TENANT_RESOURCE_NOT_FOUND")
  }

  return document
}

export async function downloadDocument(
  db: Database,
  userId: string,
  workspaceId: string,
  documentId: string,
) {
  const document = await getDocumentForUser(db, userId, workspaceId, documentId)

  return { document, blob: await readPrivateBlob(document.blobPath) }
}

export async function deleteDocument(
  db: Database,
  userId: string,
  workspaceId: string,
  documentId: string,
) {
  await assertWorkspacePermission(db, userId, workspaceId, "document:write")
  documentIdSchema.parse(documentId)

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
    throw new DocumentError("TENANT_RESOURCE_NOT_FOUND")
  }

  const versionRows = await db
    .select({ blobPath: documentVersions.blobPath })
    .from(documentVersions)
    .where(
      and(
        eq(documentVersions.documentId, document.id),
        eq(documentVersions.workspaceId, workspaceId),
      ),
    )

  const blobPaths = [
    ...new Set([document.blobPath, ...versionRows.map((row) => row.blobPath)]),
  ]
  const deletedAt = new Date()

  await db.transaction(async (tx) => {
    const [deleted] = await tx
      .update(documents)
      .set({ status: "deleted", deletedAt, updatedAt: deletedAt })
      .where(
        and(
          eq(documents.id, document.id),
          eq(documents.workspaceId, workspaceId),
          isNull(documents.deletedAt),
        ),
      )
      .returning({ id: documents.id })

    if (!deleted) {
      throw new DocumentError("TENANT_RESOURCE_NOT_FOUND")
    }

    await tx
      .update(documentVersions)
      .set({ status: "deleted" })
      .where(
        and(
          eq(documentVersions.documentId, document.id),
          eq(documentVersions.workspaceId, workspaceId),
        ),
      )

    await tx.insert(auditLogs).values({
      workspaceId,
      userId,
      action: "document.delete",
      entityType: "document",
      entityId: document.id,
      context: { blobPaths },
    })
  })

  let cleanupPending = false
  for (const blobPath of blobPaths) {
    try {
      await deletePrivateBlob(blobPath)
    } catch {
      cleanupPending = true
    }
  }

  if (cleanupPending) {
    await db.transaction(async (tx) => {
      await tx
        .update(documents)
        .set({
          metadata: { ...(document.metadata ?? {}), blobCleanupPending: true },
          updatedAt: new Date(),
        })
        .where(eq(documents.id, document.id))

      await tx.insert(auditLogs).values({
        workspaceId,
        userId,
        action: "document.delete.cleanup_pending",
        entityType: "document",
        entityId: document.id,
        context: { blobPaths },
      })
    })
  }

  return { ...document, status: "deleted" as const, deletedAt }
}

export type DocumentUploadRecord = DocumentUpload
export type DocumentRecord = Document
