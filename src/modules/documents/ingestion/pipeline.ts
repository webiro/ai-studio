import { createHash } from "node:crypto"
import { chunkDocument } from "./chunkers"
import { resolveChunkingOptions, locateBlocks } from "./chunkers/shared"
import { normalizationMetadata } from "./normalize"
import { parseDocument } from "./parsers/registry"
import type { DocumentExtension } from "../file-validation"
import type { ChunkStrategy, ParsedDocument } from "./types"

export type PreparedIngestion = {
  parsed: ParsedDocument
  chunks: ReturnType<typeof chunkDocument>
  rawTextHash: string
  normalizedTextHash: string
  normalizedCharacters: number
}

export async function prepareIngestion(
  extension: DocumentExtension,
  bytes: Uint8Array,
  strategy: ChunkStrategy,
): Promise<PreparedIngestion> {
  const parsed = await parseDocument(extension, bytes)
  const options = resolveChunkingOptions(strategy)
  const chunks = chunkDocument(parsed, options)
  const normalized = locateBlocks(parsed.blocks)

  return {
    parsed,
    chunks,
    rawTextHash: createHash("sha256").update(parsed.rawText).digest("hex"),
    normalizedTextHash: createHash("sha256")
      .update(normalized.text)
      .digest("hex"),
    normalizedCharacters: normalized.text.length,
  }
}

export function ingestionMetadata(prepared: PreparedIngestion) {
  return {
    ...prepared.parsed.metadata,
    normalization: normalizationMetadata(),
    rawTextHash: prepared.rawTextHash,
    normalizedTextHash: prepared.normalizedTextHash,
    normalizedCharacters: prepared.normalizedCharacters,
  }
}
