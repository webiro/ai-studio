import {
  bigint,
  check,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core"
import { sql } from "drizzle-orm"
import { embeddingProfiles } from "./ai"
import { users } from "./auth"
import { projects } from "./projects"
import { vector } from "./common"
import { workspaces } from "./workspaces"

export const documentStatusEnum = pgEnum("document_status", [
  "uploaded",
  "processing",
  "indexed",
  "failed",
  "deleted",
])

export const documentUploadStatusEnum = pgEnum("document_upload_status", [
  "pending",
  "completed",
  "failed",
  "expired",
])

export const jobTypeEnum = pgEnum("job_type", [
  "ingestion",
  "reindex",
  "deletion",
])

export const jobStatusEnum = pgEnum("job_status", [
  "queued",
  "running",
  "completed",
  "failed",
  "cancelled",
])

export const embeddingGenerationStatusEnum = pgEnum(
  "embedding_generation_status",
  ["pending", "running", "completed", "failed"],
)

export const knowledgeBases = pgTable(
  "knowledge_bases",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    workspaceId: uuid("workspace_id")
      .notNull()
      .references(() => workspaces.id, { onDelete: "cascade" }),
    projectId: uuid("project_id")
      .notNull()
      .references(() => projects.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    description: text("description"),
    language: text("language").notNull().default("fa"),
    settings: jsonb("settings").$type<Record<string, unknown>>(),
    createdByUserId: text("created_by_user_id").references(() => users.id, {
      onDelete: "set null",
    }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    deletedAt: timestamp("deleted_at", { withTimezone: true }),
  },
  (table) => [
    uniqueIndex("knowledge_bases_project_name_unique").on(
      table.projectId,
      table.name,
    ),
    index("knowledge_bases_workspace_idx").on(
      table.workspaceId,
      table.deletedAt,
    ),
    index("knowledge_bases_project_idx").on(table.projectId),
  ],
)

export const documents = pgTable(
  "documents",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    workspaceId: uuid("workspace_id")
      .notNull()
      .references(() => workspaces.id, { onDelete: "cascade" }),
    projectId: uuid("project_id")
      .notNull()
      .references(() => projects.id, { onDelete: "cascade" }),
    knowledgeBaseId: uuid("knowledge_base_id")
      .notNull()
      .references(() => knowledgeBases.id, { onDelete: "cascade" }),
    uploadedByUserId: text("uploaded_by_user_id").references(() => users.id, {
      onDelete: "set null",
    }),
    originalName: text("original_name").notNull(),
    blobPath: text("blob_path").notNull(),
    mimeType: text("mime_type").notNull(),
    extension: text("extension").notNull(),
    fileSize: bigint("file_size", { mode: "number" }).notNull(),
    sha256: text("sha256").notNull(),
    status: documentStatusEnum("status").notNull().default("uploaded"),
    version: integer("version").notNull().default(1),
    pageCount: integer("page_count"),
    chunkCount: integer("chunk_count"),
    errorCode: text("error_code"),
    errorMessage: text("error_message"),
    metadata: jsonb("metadata").$type<Record<string, unknown>>(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    deletedAt: timestamp("deleted_at", { withTimezone: true }),
  },
  (table) => [
    index("documents_workspace_idx").on(table.workspaceId, table.status),
    index("documents_knowledge_base_idx").on(
      table.knowledgeBaseId,
      table.status,
    ),
    index("documents_project_idx").on(table.projectId, table.deletedAt),
    index("documents_sha256_idx").on(table.workspaceId, table.sha256),
    check("documents_file_size_positive", sql`${table.fileSize} > 0`),
    check("documents_version_positive", sql`${table.version} > 0`),
  ],
)

export const documentUploads = pgTable(
  "document_uploads",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    workspaceId: uuid("workspace_id")
      .notNull()
      .references(() => workspaces.id, { onDelete: "cascade" }),
    projectId: uuid("project_id")
      .notNull()
      .references(() => projects.id, { onDelete: "cascade" }),
    knowledgeBaseId: uuid("knowledge_base_id")
      .notNull()
      .references(() => knowledgeBases.id, { onDelete: "cascade" }),
    uploadedByUserId: text("uploaded_by_user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    originalName: text("original_name").notNull(),
    blobPath: text("blob_path").notNull(),
    mimeType: text("mime_type").notNull(),
    extension: text("extension").notNull(),
    fileSize: bigint("file_size", { mode: "number" }).notNull(),
    status: documentUploadStatusEnum("status").notNull().default("pending"),
    failureCode: text("failure_code"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    completedAt: timestamp("completed_at", { withTimezone: true }),
  },
  (table) => [
    uniqueIndex("document_uploads_blob_path_unique").on(table.blobPath),
    index("document_uploads_workspace_status_idx").on(
      table.workspaceId,
      table.status,
    ),
    index("document_uploads_user_idx").on(
      table.uploadedByUserId,
      table.createdAt,
    ),
    index("document_uploads_expires_idx").on(table.expiresAt),
    check("document_uploads_file_size_positive", sql`${table.fileSize} > 0`),
  ],
)

export const documentVersions = pgTable(
  "document_versions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    workspaceId: uuid("workspace_id")
      .notNull()
      .references(() => workspaces.id, { onDelete: "cascade" }),
    documentId: uuid("document_id")
      .notNull()
      .references(() => documents.id, { onDelete: "cascade" }),
    version: integer("version").notNull(),
    blobPath: text("blob_path").notNull(),
    sha256: text("sha256").notNull(),
    fileSize: bigint("file_size", { mode: "number" }).notNull(),
    status: documentStatusEnum("status").notNull().default("uploaded"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    uniqueIndex("document_versions_document_version_unique").on(
      table.documentId,
      table.version,
    ),
    index("document_versions_workspace_idx").on(table.workspaceId),
  ],
)

export const chunks = pgTable(
  "chunks",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    workspaceId: uuid("workspace_id")
      .notNull()
      .references(() => workspaces.id, { onDelete: "cascade" }),
    projectId: uuid("project_id")
      .notNull()
      .references(() => projects.id, { onDelete: "cascade" }),
    knowledgeBaseId: uuid("knowledge_base_id")
      .notNull()
      .references(() => knowledgeBases.id, { onDelete: "cascade" }),
    documentId: uuid("document_id")
      .notNull()
      .references(() => documents.id, { onDelete: "cascade" }),
    documentVersionId: uuid("document_version_id")
      .notNull()
      .references(() => documentVersions.id, { onDelete: "cascade" }),
    chunkIndex: integer("chunk_index").notNull(),
    content: text("content").notNull(),
    contentHash: text("content_hash").notNull(),
    tokenCount: integer("token_count"),
    embeddingProfileId: uuid("embedding_profile_id").references(
      () => embeddingProfiles.id,
      { onDelete: "set null" },
    ),
    metadata: jsonb("metadata").$type<Record<string, unknown>>(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    uniqueIndex("chunks_version_index_unique").on(
      table.documentVersionId,
      table.chunkIndex,
    ),
    index("chunks_workspace_idx").on(table.workspaceId, table.knowledgeBaseId),
    index("chunks_document_idx").on(table.documentId, table.chunkIndex),
    index("chunks_embedding_profile_idx").on(table.embeddingProfileId),
    check("chunks_chunk_index_non_negative", sql`${table.chunkIndex} >= 0`),
    check(
      "chunks_token_count_positive",
      sql`${table.tokenCount} is null or ${table.tokenCount} > 0`,
    ),
  ],
)

export const embeddingGenerations = pgTable(
  "embedding_generations",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    workspaceId: uuid("workspace_id")
      .notNull()
      .references(() => workspaces.id, { onDelete: "cascade" }),
    knowledgeBaseId: uuid("knowledge_base_id")
      .notNull()
      .references(() => knowledgeBases.id, { onDelete: "cascade" }),
    embeddingProfileId: uuid("embedding_profile_id")
      .notNull()
      .references(() => embeddingProfiles.id, { onDelete: "restrict" }),
    status: embeddingGenerationStatusEnum("status")
      .notNull()
      .default("pending"),
    totalChunks: integer("total_chunks").notNull().default(0),
    embeddedChunks: integer("embedded_chunks").notNull().default(0),
    errorCode: text("error_code"),
    errorMessage: text("error_message"),
    startedAt: timestamp("started_at", { withTimezone: true }),
    completedAt: timestamp("completed_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("embedding_generations_kb_idx").on(
      table.knowledgeBaseId,
      table.status,
    ),
    index("embedding_generations_workspace_idx").on(table.workspaceId),
  ],
)

export const chunkEmbeddings = pgTable(
  "chunk_embeddings",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    workspaceId: uuid("workspace_id")
      .notNull()
      .references(() => workspaces.id, { onDelete: "cascade" }),
    generationId: uuid("generation_id")
      .notNull()
      .references(() => embeddingGenerations.id, { onDelete: "cascade" }),
    chunkId: uuid("chunk_id")
      .notNull()
      .references(() => chunks.id, { onDelete: "cascade" }),
    embedding: vector("embedding").notNull(),
    dimensions: integer("dimensions").notNull(),
    model: text("model").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    uniqueIndex("chunk_embeddings_generation_chunk_unique").on(
      table.generationId,
      table.chunkId,
    ),
    index("chunk_embeddings_workspace_idx").on(table.workspaceId),
    check(
      "chunk_embeddings_dimensions_valid",
      sql`${table.dimensions} between 1 and 8192 and vector_dims(${table.embedding}) = ${table.dimensions}`,
    ),
  ],
)

export const ingestionJobs = pgTable(
  "ingestion_jobs",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    workspaceId: uuid("workspace_id")
      .notNull()
      .references(() => workspaces.id, { onDelete: "cascade" }),
    projectId: uuid("project_id")
      .notNull()
      .references(() => projects.id, { onDelete: "cascade" }),
    knowledgeBaseId: uuid("knowledge_base_id")
      .notNull()
      .references(() => knowledgeBases.id, { onDelete: "cascade" }),
    documentId: uuid("document_id").references(() => documents.id, {
      onDelete: "cascade",
    }),
    type: jobTypeEnum("type").notNull(),
    status: jobStatusEnum("status").notNull().default("queued"),
    idempotencyKey: text("idempotency_key").notNull(),
    attempt: integer("attempt").notNull().default(0),
    maxAttempts: integer("max_attempts").notNull().default(3),
    progress: integer("progress").notNull().default(0),
    stage: text("stage"),
    payload: jsonb("payload").$type<Record<string, unknown>>(),
    errorCode: text("error_code"),
    errorMessage: text("error_message"),
    startedAt: timestamp("started_at", { withTimezone: true }),
    completedAt: timestamp("completed_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    uniqueIndex("ingestion_jobs_workspace_idempotency_unique").on(
      table.workspaceId,
      table.idempotencyKey,
    ),
    index("ingestion_jobs_workspace_status_idx").on(
      table.workspaceId,
      table.status,
    ),
    index("ingestion_jobs_document_idx").on(table.documentId),
    check(
      "ingestion_jobs_progress_valid",
      sql`${table.progress} between 0 and 100`,
    ),
  ],
)

export const ingestionJobEvents = pgTable(
  "ingestion_job_events",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    workspaceId: uuid("workspace_id")
      .notNull()
      .references(() => workspaces.id, { onDelete: "cascade" }),
    jobId: uuid("job_id")
      .notNull()
      .references(() => ingestionJobs.id, { onDelete: "cascade" }),
    stage: text("stage").notNull(),
    status: jobStatusEnum("status").notNull(),
    message: text("message"),
    metadata: jsonb("metadata").$type<Record<string, unknown>>(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("ingestion_job_events_job_idx").on(table.jobId, table.createdAt),
  ],
)

export type KnowledgeBase = typeof knowledgeBases.$inferSelect
export type Document = typeof documents.$inferSelect
export type DocumentUpload = typeof documentUploads.$inferSelect
export type DocumentVersion = typeof documentVersions.$inferSelect
export type Chunk = typeof chunks.$inferSelect
export type EmbeddingGeneration = typeof embeddingGenerations.$inferSelect
export type ChunkEmbedding = typeof chunkEmbeddings.$inferSelect
export type IngestionJob = typeof ingestionJobs.$inferSelect
