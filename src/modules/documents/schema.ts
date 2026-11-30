import { z } from "zod"
import { MAX_DOCUMENT_BYTES } from "./file-validation"

export const createProjectSchema = z.object({
  workspaceId: z.string().uuid(),
  name: z.string().trim().min(2).max(120),
  slug: z
    .string()
    .trim()
    .min(2)
    .max(64)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
    .optional(),
  description: z.string().trim().max(1000).optional(),
})

export const createKnowledgeBaseSchema = z.object({
  workspaceId: z.string().uuid(),
  projectId: z.string().uuid(),
  name: z.string().trim().min(2).max(120),
  description: z.string().trim().max(1000).optional(),
  language: z.enum(["fa", "en"]).default("fa"),
})

export const createUploadSchema = z.object({
  workspaceId: z.string().uuid(),
  projectId: z.string().uuid(),
  knowledgeBaseId: z.string().uuid(),
  originalName: z.string().trim().min(1).max(255),
  fileSize: z.number().int().positive().max(MAX_DOCUMENT_BYTES),
  mimeType: z.string().trim().max(255).optional(),
})

export const completeUploadSchema = z.object({
  blobUrl: z
    .string()
    .url()
    .max(2048)
    .refine((value) => value.startsWith("https://"), {
      message: "Blob URL must use HTTPS",
    }),
  blobPath: z.string().trim().min(1).max(1024),
  etag: z.string().trim().max(256).optional(),
})

export const ingestDocumentSchema = z.object({
  strategy: z
    .enum(["fixed", "recursive", "paragraph", "heading-aware"])
    .optional(),
})

export const chunkQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(100).default(100),
  offset: z.coerce.number().int().min(0).default(0),
})

export const workspaceIdSchema = z.string().uuid()
export const documentIdSchema = z.string().uuid()

export type CreateProjectInput = z.infer<typeof createProjectSchema>
export type CreateKnowledgeBaseInput = z.input<typeof createKnowledgeBaseSchema>
export type CreateUploadInput = z.infer<typeof createUploadSchema>
export type CompleteUploadInput = z.infer<typeof completeUploadSchema>
