import { createChunkDraft, locateBlocks, paragraphChunkRanges } from "./shared"
import type { ChunkDraft, ChunkingOptions, ParsedDocument } from "../types"

export function paragraphChunks(
  document: ParsedDocument,
  options: ChunkingOptions,
): ChunkDraft[] {
  const located = locateBlocks(document.blocks)
  return paragraphChunkRanges(located.text, options).map((range) =>
    createChunkDraft(located.text, range, located.blocks, options),
  )
}
