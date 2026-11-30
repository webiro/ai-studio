import { createHash } from "node:crypto"
import { normalizeUnicodeText } from "../normalize"
import { estimateTokenCount } from "../token"
import type {
  ChunkDraft,
  ChunkingOptions,
  ChunkStrategy,
  SourceBlock,
} from "../types"

export type LocatedBlock = SourceBlock & { start: number; end: number }
export type TextRange = { start: number; end: number }

const headingIndexCache = new WeakMap<LocatedBlock[], LocatedBlock[]>()

function headingsForBlocks(blocks: LocatedBlock[]) {
  const cached = headingIndexCache.get(blocks)
  if (cached) {
    return cached
  }
  const headings = blocks.filter((block) => block.kind === "heading")
  headingIndexCache.set(blocks, headings)
  return headings
}

export const defaultChunkingOptions: ChunkingOptions = {
  strategy: "recursive",
  maxChars: 1600,
  overlapChars: 180,
  minChars: 40,
}

export function resolveChunkingOptions(
  strategy: ChunkStrategy,
  overrides?: Partial<Omit<ChunkingOptions, "strategy">>,
): ChunkingOptions {
  const maxChars = overrides?.maxChars ?? defaultChunkingOptions.maxChars
  const overlapChars =
    overrides?.overlapChars ?? defaultChunkingOptions.overlapChars
  const minChars = overrides?.minChars ?? defaultChunkingOptions.minChars

  if (
    !Number.isInteger(maxChars) ||
    maxChars < 200 ||
    !Number.isInteger(overlapChars) ||
    overlapChars < 0 ||
    overlapChars >= maxChars ||
    !Number.isInteger(minChars) ||
    minChars < 1 ||
    minChars > maxChars
  ) {
    throw new Error("INVALID_CHUNKING_OPTIONS")
  }

  return { strategy, maxChars, overlapChars, minChars }
}

export function locateBlocks(blocks: SourceBlock[]) {
  const located: LocatedBlock[] = []
  const parts: string[] = []
  let cursor = 0

  for (const block of blocks) {
    const text = normalizeUnicodeText(block.text, {
      preserveWhitespace: block.metadata?.preformatted === true,
    })
    if (!text) {
      continue
    }

    if (parts.length > 0) {
      parts.push("\n\n")
      cursor += 2
    }

    const start = cursor
    const end = start + text.length
    located.push({ ...block, text, start, end })
    parts.push(text)
    cursor = end
  }

  return { text: parts.join(""), blocks: located }
}

export function trimRange(text: string, range: TextRange): TextRange {
  let start = range.start
  let end = range.end

  while (start < end && /\s/.test(text[start])) {
    start += 1
  }
  while (end > start && /\s/.test(text[end - 1])) {
    end -= 1
  }

  return { start, end }
}

function safeCut(text: string, start: number, end: number) {
  let value = end
  if (
    value > start + 1 &&
    value < text.length &&
    /[\uDC00-\uDFFF]/.test(text[value]) &&
    /[\uD800-\uDBFF]/.test(text[value - 1])
  ) {
    value -= 1
  }
  return value
}

export function splitRangeByLength(
  text: string,
  range: TextRange,
  maxChars: number,
  overlapChars: number,
): TextRange[] {
  const ranges: TextRange[] = []
  let start = range.start

  while (start < range.end) {
    let end = Math.min(start + maxChars, range.end)
    if (end < range.end) {
      const minimumBoundary = start + Math.floor(maxChars / 2)
      let boundary = -1
      for (let index = end; index > minimumBoundary; index -= 1) {
        if (/\s/.test(text[index - 1])) {
          boundary = index
          break
        }
      }
      if (boundary > start) {
        end = boundary
      } else {
        end = safeCut(text, start, end)
      }
    }

    const trimmed = trimRange(text, { start, end })
    if (trimmed.end > trimmed.start) {
      ranges.push(trimmed)
    }
    if (end >= range.end) {
      break
    }

    const next = Math.max(end - overlapChars, start + 1)
    start = next > start ? next : start + 1
  }

  return ranges
}

function paragraphRanges(text: string): TextRange[] {
  const ranges: TextRange[] = []
  const pattern = /\n[ \t]*\n+/g
  let start = 0
  let match: RegExpExecArray | null

  while ((match = pattern.exec(text)) !== null) {
    const range = trimRange(text, { start, end: match.index })
    if (range.end > range.start) {
      ranges.push(range)
    }
    start = match.index + match[0].length
  }

  const tail = trimRange(text, { start, end: text.length })
  if (tail.end > tail.start) {
    ranges.push(tail)
  }

  return ranges
}

function splitRecursiveRange(
  text: string,
  range: TextRange,
  maxChars: number,
): TextRange[] {
  const ranges: TextRange[] = []
  const stack: TextRange[] = [range]

  while (stack.length > 0) {
    const current = stack.pop()
    if (!current) {
      continue
    }
    if (current.end - current.start <= maxChars) {
      ranges.push(current)
      continue
    }

    const separators = [/\n[ \t]*\n+/g, /(?<=[.!؟?…])\s+/g, /\s+/g]
    let boundary = -1
    for (const pattern of separators) {
      pattern.lastIndex = current.start
      let match: RegExpExecArray | null
      while (
        (match = pattern.exec(text)) !== null &&
        match.index < current.end
      ) {
        if (match.index > current.start + Math.floor(maxChars / 2)) {
          boundary = match.index
          break
        }
      }
      if (boundary > current.start && boundary < current.end) {
        break
      }
    }

    if (boundary > current.start && boundary < current.end) {
      stack.push({ start: boundary, end: current.end })
      stack.push({ start: current.start, end: boundary })
      continue
    }

    const end = safeCut(
      text,
      current.start,
      Math.min(current.start + maxChars, current.end),
    )
    ranges.push({ start: current.start, end })
    if (end < current.end) {
      stack.push({ start: end, end: current.end })
    }
  }

  return ranges
}

function packRanges(
  text: string,
  pieces: TextRange[],
  maxChars: number,
  overlapChars: number,
) {
  const ranges: TextRange[] = []
  let current: TextRange | null = null

  for (const piece of pieces) {
    if (!current) {
      current = { ...piece }
      continue
    }

    if (piece.end - current.start <= maxChars) {
      current.end = piece.end
      continue
    }

    ranges.push(current)
    current = {
      start: Math.max(piece.start - overlapChars, piece.end - maxChars),
      end: piece.end,
    }
  }

  if (current) {
    ranges.push(current)
  }

  return ranges
    .map((range) => trimRange(text, range))
    .filter((range) => range.end > range.start)
}

export function recursiveRanges(
  text: string,
  options: ChunkingOptions,
): TextRange[] {
  const pieces = paragraphRanges(text).flatMap((range) =>
    splitRecursiveRange(text, range, options.maxChars),
  )
  return packRanges(text, pieces, options.maxChars, options.overlapChars)
}

export function paragraphChunkRanges(
  text: string,
  options: ChunkingOptions,
): TextRange[] {
  const pieces = paragraphRanges(text).flatMap((range) =>
    range.end - range.start > options.maxChars
      ? splitRangeByLength(text, range, options.maxChars, options.overlapChars)
      : [range],
  )
  return packRanges(text, pieces, options.maxChars, options.overlapChars)
}

export function headingAwareRanges(
  text: string,
  blocks: LocatedBlock[],
  options: ChunkingOptions,
): TextRange[] {
  const headings = blocks.filter((block) => block.kind === "heading")
  if (headings.length === 0) {
    return recursiveRanges(text, options)
  }

  const ranges: TextRange[] = []
  const starts = [0, ...headings.map((heading) => heading.start)]

  for (const [index, start] of starts.entries()) {
    const end = starts[index + 1] ?? text.length
    const section = trimRange(text, { start, end })
    if (section.end <= section.start) {
      continue
    }

    if (section.end - section.start <= options.maxChars) {
      ranges.push(section)
    } else {
      ranges.push(
        ...splitRangeByLength(
          text,
          section,
          options.maxChars,
          options.overlapChars,
        ),
      )
    }
  }

  return ranges
}

export function metadataForRange(
  blocks: LocatedBlock[],
  range: TextRange,
  strategy: ChunkStrategy,
) {
  let low = 0
  let high = blocks.length
  while (low < high) {
    const middle = Math.floor((low + high) / 2)
    if (blocks[middle].end <= range.start) {
      low = middle + 1
    } else {
      high = middle
    }
  }

  const overlapping: LocatedBlock[] = []
  for (let index = low; index < blocks.length; index += 1) {
    const block = blocks[index]
    if (block.start >= range.end) {
      break
    }
    overlapping.push(block)
  }

  const first = overlapping[0]
  let heading = [...overlapping]
    .reverse()
    .find((block) => block.kind === "heading")
  if (!heading) {
    const headings = headingsForBlocks(blocks)
    low = 0
    high = headings.length
    while (low < high) {
      const middle = Math.floor((low + high) / 2)
      if (headings[middle].end <= range.start) {
        low = middle + 1
      } else {
        high = middle
      }
    }
    heading = headings[low - 1]
  }

  return {
    strategy,
    source: first?.source ?? null,
    page: first?.page ?? overlapping.find((block) => block.page)?.page ?? null,
    heading: heading?.heading ?? first?.heading ?? null,
    headingLevel: heading?.headingLevel ?? first?.headingLevel ?? null,
    blockKinds: [...new Set(overlapping.map((block) => block.kind))],
  }
}

export function createChunkDraft(
  text: string,
  range: TextRange,
  blocks: LocatedBlock[],
  options: ChunkingOptions,
): ChunkDraft {
  const content = text.slice(range.start, range.end).trim()
  return {
    content,
    contentHash: createHash("sha256").update(content).digest("hex"),
    tokenCount: estimateTokenCount(content),
    metadata: metadataForRange(blocks, range, options.strategy),
  }
}
