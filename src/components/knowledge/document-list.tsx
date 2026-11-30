"use client"

import { useState } from "react"
import {
  AlertCircleIcon,
  DownloadIcon,
  FileTextIcon,
  Trash2Icon,
} from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button, buttonVariants } from "@/components/ui/button"
import {
  apiRequest,
  formatBytes,
  formatDate,
  type DocumentItem,
  type DocumentStatus,
  type KnowledgeBaseItem,
  KnowledgeApiError,
  knowledgeError,
} from "./knowledge-shared"
import type { Dictionary } from "@/i18n"
import type { Locale } from "@/i18n/config"
import { cn } from "@/lib/utils"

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

export function DocumentList({
  documents,
  knowledgeBases,
  workspaceId,
  canWrite,
  locale,
  dictionary,
  onChanged,
}: {
  documents: DocumentItem[]
  knowledgeBases: KnowledgeBaseItem[]
  workspaceId: string
  canWrite: boolean
  locale: Locale
  dictionary: Dictionary
  onChanged: () => void
}) {
  const copy = dictionary.knowledge
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null)
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null)
  const [deleteError, setDeleteError] = useState<{
    id: string
    message: string
  } | null>(null)
  const [successMessage, setSuccessMessage] = useState<string | null>(null)
  const knowledgeBaseNames = new Map(
    knowledgeBases.map((knowledgeBase) => [
      knowledgeBase.id,
      knowledgeBase.name,
    ]),
  )

  async function deleteDocument(document: DocumentItem) {
    setPendingDeleteId(document.id)
    setDeleteError(null)
    setSuccessMessage(null)

    try {
      await apiRequest<{ document: { id: string } }>(
        `/api/documents/${document.id}?workspace=${encodeURIComponent(workspaceId)}`,
        { method: "DELETE" },
      )
      setConfirmDeleteId(null)
      setSuccessMessage(copy.deleteSuccess)
      onChanged()
    } catch (error) {
      setDeleteError({
        id: document.id,
        message: knowledgeError(
          error instanceof KnowledgeApiError ? error.code : undefined,
          dictionary,
        ),
      })
    } finally {
      setPendingDeleteId(null)
    }
  }

  if (documents.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-xl border border-dashed px-6 py-14 text-center">
        <span className="bg-muted text-muted-foreground mb-4 flex size-12 items-center justify-center rounded-full">
          <FileTextIcon className="size-5" aria-hidden="true" />
        </span>
        <p className="font-medium">{copy.emptyTitle}</p>
        <p className="text-muted-foreground mt-1 max-w-sm text-sm">
          {copy.emptyDescription}
        </p>
      </div>
    )
  }

  return (
    <div className="space-y-3">
      {successMessage ? (
        <p role="status" className="text-success text-sm">
          {successMessage}
        </p>
      ) : null}
      <ul className="divide-y rounded-xl border">
        {documents.map((document) => {
          const statusLabel = {
            uploaded: copy.statusUploaded,
            processing: copy.statusProcessing,
            indexed: copy.statusIndexed,
            failed: copy.statusFailed,
            deleted: copy.statusDeleted,
          }[document.status]
          const isConfirming = confirmDeleteId === document.id
          const isPending = pendingDeleteId === document.id

          return (
            <li key={document.id} className="p-4">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
                <div className="flex min-w-0 flex-1 items-start gap-3">
                  <span className="bg-muted text-muted-foreground flex size-10 shrink-0 items-center justify-center rounded-lg border">
                    <FileTextIcon className="size-4" aria-hidden="true" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p
                      className="truncate font-medium"
                      dir="auto"
                      title={document.originalName}
                    >
                      {document.originalName}
                    </p>
                    <p className="text-muted-foreground mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
                      <span dir="auto">
                        {knowledgeBaseNames.get(document.knowledgeBaseId) ??
                          copy.knowledgeBase}
                      </span>
                      <span>{formatBytes(document.fileSize, locale)}</span>
                      <span>
                        {copy.version} {document.version}
                      </span>
                    </p>
                    <p className="text-muted-foreground mt-1 text-xs">
                      {formatDate(document.createdAt, locale)}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 sm:justify-end">
                  <Badge variant={statusVariants[document.status]}>
                    {statusLabel}
                  </Badge>
                  <a
                    href={`/api/documents/${document.id}/download?workspace=${encodeURIComponent(workspaceId)}`}
                    className={cn(
                      buttonVariants({ variant: "outline", size: "sm" }),
                      "min-h-11 sm:min-h-9",
                    )}
                    aria-label={`${copy.download}: ${document.originalName}`}
                  >
                    <DownloadIcon aria-hidden="true" />
                    <span className="hidden sm:inline">{copy.download}</span>
                  </a>
                  {canWrite ? (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="text-destructive min-h-11 sm:min-h-9"
                      onClick={() => {
                        setConfirmDeleteId(document.id)
                        setDeleteError(null)
                        setSuccessMessage(null)
                      }}
                      aria-label={`${copy.delete}: ${document.originalName}`}
                    >
                      <Trash2Icon aria-hidden="true" />
                      <span className="hidden sm:inline">{copy.delete}</span>
                    </Button>
                  ) : null}
                </div>
              </div>

              {isConfirming ? (
                <div
                  role="group"
                  aria-labelledby={`delete-title-${document.id}`}
                  className="border-destructive/30 bg-destructive/5 mt-4 rounded-lg border p-4"
                >
                  <div className="flex items-start gap-3">
                    <AlertCircleIcon
                      className="text-destructive mt-0.5 size-4 shrink-0"
                      aria-hidden="true"
                    />
                    <div className="min-w-0 flex-1">
                      <p
                        id={`delete-title-${document.id}`}
                        className="text-destructive text-sm font-medium"
                      >
                        {copy.deleteTitle}
                      </p>
                      <p className="text-muted-foreground mt-1 text-sm">
                        {copy.deleteDescription}
                      </p>
                      {deleteError?.id === document.id ? (
                        <p
                          role="alert"
                          className="text-destructive mt-2 text-sm"
                        >
                          {deleteError.message}
                        </p>
                      ) : null}
                      <div className="mt-3 flex flex-wrap gap-2">
                        <Button
                          type="button"
                          variant="destructive"
                          size="sm"
                          className="min-h-11 sm:min-h-9"
                          disabled={isPending}
                          onClick={() => deleteDocument(document)}
                        >
                          {isPending
                            ? dictionary.common.loading
                            : copy.deleteConfirm}
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          className="min-h-11 sm:min-h-9"
                          disabled={isPending}
                          onClick={() => setConfirmDeleteId(null)}
                          autoFocus
                        >
                          {copy.deleteCancel}
                        </Button>
                      </div>
                    </div>
                  </div>
                </div>
              ) : null}
            </li>
          )
        })}
      </ul>
    </div>
  )
}
