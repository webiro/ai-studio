import { DocumentIngestionError } from "../errors"
import type { ChunkDraft, ChunkingOptions, ParsedDocument } from "../types"
import { fixedChunks } from "./fixed"
import { headingAwareChunks } from "./heading-aware"
import { paragraphChunks } from "./paragraph"
import { recursiveChunks } from "./recursive"

const chunkers = {
  fixed: fixedChunks,
  recursive: recursiveChunks,
  paragraph: paragraphChunks,
  "heading-aware": headingAwareChunks,
}

export function chunkDocument(
  document: ParsedDocument,
  options: ChunkingOptions,
): ChunkDraft[] {
  const chunks = chunkers[options.strategy](document, options)
    .map((chunk) => ({ ...chunk, content: chunk.content.trim() }))
    .filter((chunk) => chunk.content.length > 0)

  if (chunks.length === 0) {
    throw new DocumentIngestionError("DOCUMENT_NO_TEXT")
  }

  return chunks.map((chunk, index) => ({
    ...chunk,
    metadata: { ...chunk.metadata, chunkIndex: index },
  }))
}
