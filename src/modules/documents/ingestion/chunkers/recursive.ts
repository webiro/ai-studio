import { createChunkDraft, locateBlocks, recursiveRanges } from "./shared"
import type { ChunkDraft, ChunkingOptions, ParsedDocument } from "../types"

export function recursiveChunks(
  document: ParsedDocument,
  options: ChunkingOptions,
): ChunkDraft[] {
  const located = locateBlocks(document.blocks)
  return recursiveRanges(located.text, options).map((range) =>
    createChunkDraft(located.text, range, located.blocks, options),
  )
}
