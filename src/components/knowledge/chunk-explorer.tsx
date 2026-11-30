"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import { FileTextIcon, LayersIcon, LoaderCircleIcon } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet"
import type { Dictionary } from "@/i18n"
import type { Locale } from "@/i18n/config"
import {
  type DocumentItem,
  type DocumentStatus,
  KnowledgeApiError,
  apiRequest,
  knowledgeError,
} from "./knowledge-shared"

const PAGE_SIZE = 50

type ChunkItem = {
  id: string
  chunkIndex: number
  content: string
  tokenCount: number | null
  embeddingProfileId: string | null
  metadata: Record<string, unknown> | null
}

type ChunkExplorerResponse = {
  document: {
    id: string
    originalName: string
    status: DocumentStatus
    version: number
    pageCount: number | null
    chunkCount: number | null
    errorCode: string | null
  }
  chunks: ChunkItem[]
  total: number
}

const statusVariants: Record<
  DocumentStatus,
  "default" | "secondary" | "outline" | "destructive"
> = {
  uploaded: "outline",
  processing: "secondary",
  indexed: "default",
  failed: "destructive",
  deleted: "outline",
}

export function ChunkExplorer({
  document,
  workspaceId,
  locale,
  dictionary,
  onClose,
}: {
  document: DocumentItem
  workspaceId: string
  locale: Locale
  dictionary: Dictionary
  onClose: () => void
}) {
  const copy = dictionary.knowledge
  const [chunks, setChunks] = useState<ChunkItem[]>([])
  const [documentInfo, setDocumentInfo] = useState<
    ChunkExplorerResponse["document"] | null
  >(null)
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const requestId = useRef(0)
  const numberFormatter = new Intl.NumberFormat(
    locale === "fa" ? "fa-IR" : "en-US",
  )

  const fetchPage = useCallback(
    (offset: number) =>
      apiRequest<ChunkExplorerResponse>(
        `/api/documents/${document.id}/chunks?workspace=${encodeURIComponent(workspaceId)}&limit=${PAGE_SIZE}&offset=${offset}`,
      ),
    [document.id, workspaceId],
  )

  async function loadPage(offset: number, append: boolean) {
    const currentRequest = ++requestId.current
    setLoading(true)
    setError(null)

    try {
      const payload = await fetchPage(offset)
      if (currentRequest !== requestId.current) {
        return
      }

      setDocumentInfo(payload.document)
      setTotal(payload.total)
      setChunks((current) =>
        append ? [...current, ...payload.chunks] : payload.chunks,
      )
    } catch (caught) {
      if (currentRequest !== requestId.current) {
        return
      }
      setError(
        knowledgeError(
          caught instanceof KnowledgeApiError ? caught.code : undefined,
          dictionary,
        ),
      )
    } finally {
      if (currentRequest === requestId.current) {
        setLoading(false)
      }
    }
  }

  useEffect(() => {
    let active = true
    const currentRequest = ++requestId.current

    void fetchPage(0)
      .then((payload) => {
        if (!active || currentRequest !== requestId.current) {
          return
        }
        setDocumentInfo(payload.document)
        setTotal(payload.total)
        setChunks(payload.chunks)
      })
      .catch((caught: unknown) => {
        if (!active || currentRequest !== requestId.current) {
          return
        }
        setError(
          knowledgeError(
            caught instanceof KnowledgeApiError ? caught.code : undefined,
            dictionary,
          ),
        )
      })
      .finally(() => {
        if (active && currentRequest === requestId.current) {
          setLoading(false)
        }
      })

    return () => {
      active = false
      requestId.current += 1
    }
  }, [dictionary, fetchPage])

  const currentDocument = documentInfo ?? document
  const statusLabel = {
    uploaded: copy.statusUploaded,
    processing: copy.statusProcessing,
    indexed: copy.statusIndexed,
    failed: copy.statusFailed,
    deleted: copy.statusDeleted,
  }[currentDocument.status]

  return (
    <Sheet open onOpenChange={(open) => !open && onClose()}>
      <SheetContent
        side={locale === "fa" ? "left" : "right"}
        closeLabel={copy.close}
        className="sm:max-w-2xl"
      >
        <SheetHeader className="pe-12">
          <SheetTitle>{copy.chunksTitle}</SheetTitle>
          <SheetDescription className="line-clamp-2" dir="auto">
            {document.originalName}
          </SheetDescription>
        </SheetHeader>

        <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-4">
          <div className="mb-4 flex flex-wrap items-center gap-2">
            <Badge variant={statusVariants[currentDocument.status]}>
              {statusLabel}
            </Badge>
            <Badge variant="outline">
              <LayersIcon aria-hidden="true" />
              {copy.chunkCount}: {numberFormatter.format(total)}
            </Badge>
            {currentDocument.pageCount !== null ? (
              <Badge variant="outline">
                {copy.pageCount}:{" "}
                {numberFormatter.format(currentDocument.pageCount)}
              </Badge>
            ) : null}
            <Badge variant="outline">
              {copy.version} {numberFormatter.format(currentDocument.version)}
            </Badge>
          </div>

          <p className="text-muted-foreground mb-4 text-sm">
            {copy.chunksDescription}
          </p>

          {error ? (
            <div
              role="alert"
              className="border-destructive/30 bg-destructive/5 text-destructive mb-4 rounded-lg border px-4 py-3 text-sm"
            >
              {error}
            </div>
          ) : null}

          {loading && chunks.length === 0 ? (
            <div
              role="status"
              className="text-muted-foreground flex min-h-48 items-center justify-center gap-2 text-sm"
            >
              <LoaderCircleIcon
                className="size-4 animate-spin"
                aria-hidden="true"
              />
              {dictionary.common.loading}
            </div>
          ) : null}

          {!loading && chunks.length === 0 && !error ? (
            <div className="flex flex-col items-center justify-center rounded-xl border border-dashed px-6 py-14 text-center">
              <span className="bg-muted text-muted-foreground mb-4 flex size-12 items-center justify-center rounded-full">
                <FileTextIcon className="size-5" aria-hidden="true" />
              </span>
              <p className="font-medium">{copy.noChunks}</p>
              <p className="text-muted-foreground mt-1 max-w-sm text-sm">
                {copy.noChunksDescription}
              </p>
            </div>
          ) : null}

          {chunks.length > 0 ? (
            <ol className="space-y-3">
              {chunks.map((chunk) => (
                <li key={chunk.id} className="bg-card rounded-xl border p-4">
                  <ChunkMetadata
                    chunk={chunk}
                    copy={copy}
                    formatter={numberFormatter}
                    locale={locale}
                  />
                  <p
                    className="mt-3 text-sm leading-7 break-words whitespace-pre-wrap"
                    dir="auto"
                  >
                    {chunk.content}
                  </p>
                </li>
              ))}
            </ol>
          ) : null}

          {chunks.length < total ? (
            <Button
              type="button"
              variant="outline"
              className="mt-4 w-full"
              disabled={loading}
              onClick={() => void loadPage(chunks.length, true)}
            >
              {loading ? (
                <LoaderCircleIcon className="animate-spin" aria-hidden="true" />
              ) : null}
              {copy.loadMore}
            </Button>
          ) : null}
        </div>
      </SheetContent>
    </Sheet>
  )
}

function ChunkMetadata({
  chunk,
  copy,
  formatter,
  locale,
}: {
  chunk: ChunkItem
  copy: Dictionary["knowledge"]
  formatter: Intl.NumberFormat
  locale: Locale
}) {
  const metadata = chunk.metadata ?? {}
  const source = textValue(metadata.source)
  const heading = textValue(metadata.heading)
  const embeddingProfile = recordValue(metadata.embeddingProfile)
  const embeddingName = textValue(embeddingProfile?.name)
  const page = numberValue(metadata.page)
  const blockKinds = Array.isArray(metadata.blockKinds)
    ? metadata.blockKinds.filter(
        (value): value is string => typeof value === "string",
      )
    : []

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <span className="bg-muted rounded-md px-2 py-1 text-xs font-medium">
          {copy.chunkIndex} {formatter.format(chunk.chunkIndex + 1)}
        </span>
        {chunk.tokenCount !== null ? (
          <span className="text-muted-foreground text-xs">
            {copy.tokenCount}: {formatter.format(chunk.tokenCount)}
          </span>
        ) : null}
      </div>
      <dl className="text-muted-foreground grid gap-2 text-xs sm:grid-cols-2">
        {source ? (
          <div className="min-w-0">
            <dt className="font-medium">{copy.source}</dt>
            <dd className="truncate" dir="auto" title={source}>
              {source}
            </dd>
          </div>
        ) : null}
        {page !== null ? (
          <div>
            <dt className="font-medium">{copy.page}</dt>
            <dd>{formatter.format(page)}</dd>
          </div>
        ) : null}
        {heading ? (
          <div className="min-w-0 sm:col-span-2">
            <dt className="font-medium">{copy.heading}</dt>
            <dd dir="auto">{heading}</dd>
          </div>
        ) : null}
        <div className="min-w-0 sm:col-span-2">
          <dt className="font-medium">{copy.embeddingProfile}</dt>
          <dd className="truncate" dir="auto">
            {embeddingName ?? copy.noEmbeddingProfile}
          </dd>
        </div>
        {blockKinds.length > 0 ? (
          <div className="min-w-0 sm:col-span-2">
            <dt className="font-medium">{copy.blockTypes}</dt>
            <dd dir="auto">{blockKinds.join(locale === "fa" ? "، " : ", ")}</dd>
          </div>
        ) : null}
      </dl>
    </div>
  )
}

function textValue(value: unknown) {
  return typeof value === "string" && value.trim() ? value : null
}

function numberValue(value: unknown) {
  return typeof value === "number" && Number.isFinite(value) ? value : null
}

function recordValue(value: unknown) {
  return value !== null && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null
}
