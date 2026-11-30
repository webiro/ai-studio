import { createChunkDraft, headingAwareRanges, locateBlocks } from "./shared"
import type { ChunkDraft, ChunkingOptions, ParsedDocument } from "../types"

export function headingAwareChunks(
  document: ParsedDocument,
  options: ChunkingOptions,
): ChunkDraft[] {
  const located = locateBlocks(document.blocks)
  return headingAwareRanges(located.text, located.blocks, options).map(
    (range) => createChunkDraft(located.text, range, located.blocks, options),
  )
}
