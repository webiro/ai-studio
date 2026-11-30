"use client"

import { useRef, useState, type FormEvent } from "react"
import { upload } from "@vercel/blob/client"
import {
  CheckCircle2Icon,
  FileUpIcon,
  FolderOpenIcon,
  Loader2Icon,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  getDocumentAcceptAttribute,
  resolveDocumentMetadata,
  DocumentValidationError,
} from "@/modules/documents/file-validation"
import type { Dictionary } from "@/i18n"
import type { Locale } from "@/i18n/config"
import {
  apiRequest,
  type KnowledgeBaseItem,
  KnowledgeApiError,
  knowledgeError,
} from "./knowledge-shared"

type UploadStage = "idle" | "uploading" | "validating"

export function DocumentUpload({
  knowledgeBase,
  workspaceId,
  canWrite,
  locale,
  dictionary,
  onUploaded,
}: {
  knowledgeBase: KnowledgeBaseItem | null
  workspaceId: string
  canWrite: boolean
  locale: Locale
  dictionary: Dictionary
  onUploaded: () => void
}) {
  const copy = dictionary.knowledge
  const inputRef = useRef<HTMLInputElement>(null)
  const [file, setFile] = useState<File | null>(null)
  const [stage, setStage] = useState<UploadStage>("idle")
  const [progress, setProgress] = useState(0)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)
  const busy = stage !== "idle"
  const progressFormatter = new Intl.NumberFormat(
    locale === "fa" ? "fa-IR" : "en-US",
  )

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!file || !knowledgeBase || !canWrite || busy) return

    setError(null)
    setSuccess(false)

    try {
      const metadata = resolveDocumentMetadata({
        originalName: file.name,
        fileSize: file.size,
        mimeType: file.type,
      })
      setStage("uploading")
      setProgress(0)

      const session = await apiRequest<{
        upload: { id: string; blobPath: string }
      }>("/api/documents/uploads", {
        method: "POST",
        body: JSON.stringify({
          workspaceId,
          projectId: knowledgeBase.projectId,
          knowledgeBaseId: knowledgeBase.id,
          originalName: metadata.originalName,
          fileSize: metadata.fileSize,
          mimeType: metadata.mimeType,
        }),
      })

      const blob = await upload(session.upload.blobPath, file, {
        access: "private",
        handleUploadUrl: "/api/documents/blob",
        clientPayload: JSON.stringify({ uploadId: session.upload.id }),
        contentType: metadata.mimeType,
        onUploadProgress: ({ percentage }) => {
          setProgress(Math.round(percentage))
        },
      })

      setStage("validating")
      setProgress(100)
      await apiRequest<{ document: { id: string } }>(
        `/api/documents/uploads/${session.upload.id}/complete`,
        {
          method: "POST",
          body: JSON.stringify({
            blobUrl: blob.url,
            blobPath: blob.pathname,
          }),
        },
      )

      setSuccess(true)
      setFile(null)
      if (inputRef.current) inputRef.current.value = ""
      onUploaded()
    } catch (uploadError) {
      const code =
        uploadError instanceof KnowledgeApiError ||
        uploadError instanceof DocumentValidationError
          ? uploadError.code
          : undefined
      setError(code ? knowledgeError(code, dictionary) : copy.uploadFailed)
    } finally {
      setStage("idle")
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <FileUpIcon className="text-primary size-4" aria-hidden="true" />
          {copy.uploadTitle}
        </CardTitle>
        <CardDescription>{copy.uploadDescription}</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <input
              ref={inputRef}
              id="document-file"
              type="file"
              accept={getDocumentAcceptAttribute()}
              disabled={!knowledgeBase || !canWrite || busy}
              onChange={(event) => {
                setFile(event.target.files?.[0] ?? null)
                setError(null)
                setSuccess(false)
              }}
              aria-label={copy.chooseFile}
              tabIndex={-1}
              className="hidden"
            />
            <div className="flex items-center gap-3">
              <Button
                type="button"
                variant="outline"
                className="min-h-11 shrink-0"
                disabled={!knowledgeBase || !canWrite || busy}
                onClick={() => inputRef.current?.click()}
                aria-describedby="document-file-hint"
              >
                <FolderOpenIcon aria-hidden="true" />
                {copy.chooseFile}
              </Button>
              <p
                className="text-muted-foreground min-w-0 flex-1 truncate text-sm"
                dir="auto"
              >
                {file?.name ?? copy.noFileSelected}
              </p>
            </div>
            <p
              id="document-file-hint"
              className="text-muted-foreground text-xs"
            >
              {copy.allowedTypes}
            </p>
            <p className="text-muted-foreground text-xs">{copy.maxSize}</p>
          </div>

          {!knowledgeBase ? (
            <p className="text-muted-foreground rounded-lg border border-dashed p-3 text-sm">
              {copy.noKnowledgeBases}
            </p>
          ) : null}
          {!canWrite ? (
            <p className="text-muted-foreground text-sm">{copy.readOnly}</p>
          ) : null}

          {busy ? (
            <div className="space-y-2" aria-live="polite">
              <div className="flex items-center justify-between gap-3 text-xs">
                <span className="flex items-center gap-2">
                  <Loader2Icon
                    className="size-3.5 animate-spin"
                    aria-hidden="true"
                  />
                  {stage === "validating" ? copy.validating : copy.uploading}
                </span>
                <span>{progressFormatter.format(progress)}%</span>
              </div>
              <progress
                value={progress}
                max={100}
                aria-label={
                  stage === "validating" ? copy.validating : copy.uploading
                }
                className="accent-primary h-2 w-full"
              >
                {progressFormatter.format(progress)}%
              </progress>
            </div>
          ) : null}

          {error ? (
            <p role="alert" className="text-destructive text-sm">
              {error}
            </p>
          ) : null}
          {success ? (
            <p
              role="status"
              className="text-success flex items-center gap-2 text-sm"
            >
              <CheckCircle2Icon className="size-4" aria-hidden="true" />
              {copy.uploadSuccess}
            </p>
          ) : null}

          <Button
            type="submit"
            disabled={!file || !knowledgeBase || !canWrite || busy}
            className="min-h-11 w-full"
          >
            {busy ? dictionary.common.loading : copy.uploadSubmit}
          </Button>
        </form>
      </CardContent>
    </Card>
  )
}
