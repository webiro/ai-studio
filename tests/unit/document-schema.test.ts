import { describe, expect, it } from "vitest"
import {
  completeUploadSchema,
  createKnowledgeBaseSchema,
  createProjectSchema,
  createUploadSchema,
  documentIdSchema,
  workspaceIdSchema,
} from "@/modules/documents/schema"

const workspaceId = "11111111-1111-4111-8111-111111111111"
const projectId = "22222222-2222-4222-8222-222222222222"
const knowledgeBaseId = "33333333-3333-4333-8333-333333333333"

describe("document schemas", () => {
  it("validates and trims project input", () => {
    expect(
      createProjectSchema.parse({
        workspaceId,
        name: "  پروژهٔ پژوهش  ",
        slug: " research ",
      }),
    ).toEqual({
      workspaceId,
      name: "پروژهٔ پژوهش",
      slug: "research",
    })
  })

  it("defaults knowledge bases to Persian and restricts language", () => {
    expect(
      createKnowledgeBaseSchema.parse({
        workspaceId,
        projectId,
        name: "  پایهٔ دانش  ",
      }),
    ).toMatchObject({ name: "پایهٔ دانش", language: "fa" })
    expect(
      createKnowledgeBaseSchema.safeParse({
        workspaceId,
        projectId,
        name: "پایهٔ دانش",
        language: "de",
      }).success,
    ).toBe(false)
  })

  it("validates upload metadata and the 25 MB boundary", () => {
    expect(
      createUploadSchema.parse({
        workspaceId,
        projectId,
        knowledgeBaseId,
        originalName: " document.txt ",
        fileSize: 1,
        mimeType: " text/plain ",
      }),
    ).toMatchObject({ originalName: "document.txt", mimeType: "text/plain" })

    expect(
      createUploadSchema.safeParse({
        workspaceId,
        projectId,
        knowledgeBaseId,
        originalName: "document.txt",
        fileSize: 25 * 1024 * 1024 + 1,
      }).success,
    ).toBe(false)
  })

  it("requires HTTPS blob URLs and valid identifiers", () => {
    expect(
      completeUploadSchema.parse({
        blobUrl: "https://example.private.blob.vercel-storage.com/source.txt",
        blobPath: "workspaces/example/source.txt",
      }),
    ).toMatchObject({ blobPath: "workspaces/example/source.txt" })
    expect(
      completeUploadSchema.safeParse({
        blobUrl: "http://example.com/source.txt",
        blobPath: "source.txt",
      }).success,
    ).toBe(false)
    expect(workspaceIdSchema.safeParse(workspaceId).success).toBe(true)
    expect(documentIdSchema.safeParse(projectId).success).toBe(true)
    expect(workspaceIdSchema.safeParse("not-a-uuid").success).toBe(false)
  })
})
