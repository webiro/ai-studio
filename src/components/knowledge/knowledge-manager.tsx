"use client"

import { useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { DatabaseIcon, FolderKanbanIcon } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { buttonVariants } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { DocumentList } from "./document-list"
import { DocumentUpload } from "./document-upload"
import { LibraryStructure } from "./library-structure"
import {
  type DocumentItem,
  type KnowledgeBaseItem,
  type ProjectItem,
  type WorkspaceOption,
  inputClassName,
} from "./knowledge-shared"
import type { Dictionary } from "@/i18n"
import type { Locale } from "@/i18n/config"
import { cn } from "@/lib/utils"

export function KnowledgeManager({
  locale,
  dictionary,
  workspaces,
  selectedWorkspace,
  projects,
  knowledgeBases,
  documents,
  initialProjectId,
  initialKnowledgeBaseId,
}: {
  locale: Locale
  dictionary: Dictionary
  workspaces: WorkspaceOption[]
  selectedWorkspace: WorkspaceOption | null
  projects: ProjectItem[]
  knowledgeBases: KnowledgeBaseItem[]
  documents: DocumentItem[]
  initialProjectId?: string
  initialKnowledgeBaseId?: string
}) {
  const copy = dictionary.knowledge
  const router = useRouter()
  const [selectedProjectId, setSelectedProjectId] = useState(
    initialProjectId ?? projects[0]?.id ?? "",
  )
  const [selectedKnowledgeBaseId, setSelectedKnowledgeBaseId] = useState(
    initialKnowledgeBaseId ?? "",
  )
  const selectedProject =
    projects.find((project) => project.id === selectedProjectId) ??
    projects[0] ??
    null
  const projectKnowledgeBases = selectedProject
    ? knowledgeBases.filter(
        (knowledgeBase) => knowledgeBase.projectId === selectedProject.id,
      )
    : []
  const selectedKnowledgeBase =
    projectKnowledgeBases.find(
      (knowledgeBase) => knowledgeBase.id === selectedKnowledgeBaseId,
    ) ??
    projectKnowledgeBases[0] ??
    null
  const visibleDocuments = selectedKnowledgeBase
    ? documents.filter(
        (document) => document.knowledgeBaseId === selectedKnowledgeBase.id,
      )
    : []
  const canWrite =
    selectedWorkspace?.role === "owner" ||
    selectedWorkspace?.role === "admin" ||
    selectedWorkspace?.role === "member"
  const numberFormatter = new Intl.NumberFormat(
    locale === "fa" ? "fa-IR" : "en-US",
  )

  function changeProject(projectId: string) {
    setSelectedProjectId(projectId)
    setSelectedKnowledgeBaseId(
      knowledgeBases.find(
        (knowledgeBase) => knowledgeBase.projectId === projectId,
      )?.id ?? "",
    )
  }

  function refreshLibrary() {
    router.refresh()
  }

  if (!selectedWorkspace) {
    return (
      <div className="space-y-6">
        <PageHeading dictionary={dictionary} />
        <Card>
          <CardContent className="flex flex-col items-center justify-center px-6 py-16 text-center">
            <span className="bg-muted text-muted-foreground mb-4 flex size-12 items-center justify-center rounded-full">
              <DatabaseIcon className="size-5" aria-hidden="true" />
            </span>
            <p className="font-medium">{copy.noWorkspaceTitle}</p>
            <p className="text-muted-foreground mt-1 max-w-md text-sm">
              {copy.noWorkspaceDescription}
            </p>
            <Link
              href={`/${locale}/workspace`}
              className={cn(buttonVariants({ className: "mt-5 min-h-11" }))}
            >
              {copy.goToWorkspaces}
            </Link>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <PageHeading dictionary={dictionary} />
        <div className="w-full space-y-1.5 lg:w-72">
          <label htmlFor="knowledge-workspace" className="text-sm font-medium">
            {copy.selectWorkspace}
          </label>
          <select
            id="knowledge-workspace"
            value={selectedWorkspace.id}
            disabled={workspaces.length <= 1}
            onChange={(event) => {
              router.push(
                `/${locale}/knowledge?workspace=${encodeURIComponent(event.target.value)}`,
              )
            }}
            className={inputClassName}
          >
            {workspaces.map((workspace) => (
              <option key={workspace.id} value={workspace.id}>
                {workspace.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      <dl className="grid grid-cols-3 divide-x rounded-xl border rtl:divide-x-reverse">
        <LibraryStat
          icon={FolderKanbanIcon}
          label={copy.projects}
          value={numberFormatter.format(projects.length)}
        />
        <LibraryStat
          icon={DatabaseIcon}
          label={copy.knowledgeBases}
          value={numberFormatter.format(knowledgeBases.length)}
        />
        <LibraryStat
          icon={DatabaseIcon}
          label={copy.documents}
          value={numberFormatter.format(documents.length)}
        />
      </dl>

      {!canWrite ? (
        <p className="text-muted-foreground bg-muted/40 rounded-lg border px-4 py-3 text-sm">
          {copy.readOnly}
        </p>
      ) : null}

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_22rem]">
        <Card>
          <CardHeader>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <CardTitle>{copy.documentsTitle}</CardTitle>
                <CardDescription>{copy.documentsDescription}</CardDescription>
              </div>
              {selectedKnowledgeBase ? (
                <Badge variant="outline" dir="auto">
                  {selectedKnowledgeBase.name}
                </Badge>
              ) : null}
            </div>
          </CardHeader>
          <CardContent>
            {selectedKnowledgeBase ? (
              <DocumentList
                key={selectedKnowledgeBase.id}
                documents={visibleDocuments}
                knowledgeBases={knowledgeBases}
                workspaceId={selectedWorkspace.id}
                canWrite={canWrite}
                locale={locale}
                dictionary={dictionary}
                onChanged={refreshLibrary}
              />
            ) : (
              <div className="rounded-xl border border-dashed px-6 py-14 text-center">
                <p className="font-medium">{copy.noKnowledgeBases}</p>
                <p className="text-muted-foreground mt-1 text-sm">
                  {copy.createKnowledgeBaseDescription}
                </p>
              </div>
            )}
          </CardContent>
        </Card>

        <aside className="space-y-6">
          <LibraryStructure
            workspaceId={selectedWorkspace.id}
            projects={projects}
            knowledgeBases={knowledgeBases}
            selectedProject={selectedProject}
            selectedKnowledgeBase={selectedKnowledgeBase}
            canWrite={canWrite}
            dictionary={dictionary}
            onProjectChange={changeProject}
            onKnowledgeBaseChange={setSelectedKnowledgeBaseId}
            onProjectCreated={(project) => {
              setSelectedProjectId(project.id)
              setSelectedKnowledgeBaseId("")
              refreshLibrary()
            }}
            onKnowledgeBaseCreated={(knowledgeBase) => {
              setSelectedProjectId(knowledgeBase.projectId)
              setSelectedKnowledgeBaseId(knowledgeBase.id)
              refreshLibrary()
            }}
          />
          <DocumentUpload
            knowledgeBase={selectedKnowledgeBase}
            workspaceId={selectedWorkspace.id}
            canWrite={canWrite}
            locale={locale}
            dictionary={dictionary}
            onUploaded={refreshLibrary}
          />
        </aside>
      </div>
    </div>
  )
}

function PageHeading({ dictionary }: { dictionary: Dictionary }) {
  return (
    <div>
      <h1 className="text-2xl font-semibold tracking-tight">
        {dictionary.knowledge.title}
      </h1>
      <p className="text-muted-foreground mt-1 max-w-2xl text-sm">
        {dictionary.knowledge.description}
      </p>
    </div>
  )
}

function LibraryStat({
  icon: Icon,
  label,
  value,
}: {
  icon: typeof FolderKanbanIcon
  label: string
  value: string
}) {
  return (
    <div className="flex min-w-0 items-center gap-3 p-4">
      <Icon
        className="text-muted-foreground hidden size-4 shrink-0 sm:block"
        aria-hidden="true"
      />
      <div className="min-w-0">
        <dt className="text-muted-foreground truncate text-xs">{label}</dt>
        <dd className="mt-0.5 text-lg font-semibold tabular-nums">{value}</dd>
      </div>
    </div>
  )
}
