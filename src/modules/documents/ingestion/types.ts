import type { DocumentExtension } from "../file-validation"

export type SourceBlockKind =
  "page" | "heading" | "paragraph" | "table" | "row" | "field" | "text"

export type SourceBlock = {
  text: string
  kind: SourceBlockKind
  page?: number
  heading?: string
  headingLevel?: number
  source?: string
  metadata?: Record<string, unknown>
}

export type ParsedDocument = {
  rawText: string
  blocks: SourceBlock[]
  metadata: Record<string, unknown>
}

export type DocumentParser = (bytes: Uint8Array) => Promise<ParsedDocument>

export type ChunkStrategy =
  "fixed" | "recursive" | "paragraph" | "heading-aware"

export type ChunkingOptions = {
  strategy: ChunkStrategy
  maxChars: number
  overlapChars: number
  minChars: number
}

export type ChunkDraft = {
  content: string
  contentHash: string
  tokenCount: number
  metadata: Record<string, unknown>
}

export type IngestionSelection = {
  strategy: ChunkStrategy
  embeddingProfileId: string | null
}

export type ParsedExtension = DocumentExtension
