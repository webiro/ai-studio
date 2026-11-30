const wordSegmenter = new Intl.Segmenter(undefined, { granularity: "word" })

export function estimateTokenCount(value: string) {
  const text = value.trim()
  if (!text) {
    return 0
  }

  let wordCount = 0
  for (const segment of wordSegmenter.segment(text)) {
    if (segment.isWordLike) {
      wordCount += 1
    }
  }

  const compactCharacters = Array.from(text.replace(/\s/g, "")).length
  return Math.max(
    1,
    Math.ceil(Math.max(wordCount * 1.25, compactCharacters / 4)),
  )
}
