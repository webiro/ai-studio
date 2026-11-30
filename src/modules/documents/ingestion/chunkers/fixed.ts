import {
  createChunkDraft,
  locateBlocks,
  splitRangeByLength,
  type TextRange,
} from "./shared"
import type { ChunkDraft, ChunkingOptions, ParsedDocument } from "../types"

export function fixedChunks(
  document: ParsedDocument,
  options: ChunkingOptions,
): ChunkDraft[] {
  const located = locateBlocks(document.blocks)
  const ranges = splitRangeByLength(
    located.text,
    { start: 0, end: located.text.length },
    options.maxChars,
    options.overlapChars,
  )

  return ranges.map((range: TextRange) =>
    createChunkDraft(located.text, range, located.blocks, options),
  )
}
