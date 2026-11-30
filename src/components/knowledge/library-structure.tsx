"use client"

import { useState, type FormEvent } from "react"
import { CheckCircle2Icon, PlusIcon } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import type { Dictionary } from "@/i18n"
import { cn } from "@/lib/utils"
import {
  apiRequest,
  inputClassName,
  type KnowledgeBaseItem,
  KnowledgeApiError,
  knowledgeError,
  type ProjectItem,
} from "./knowledge-shared"

function CreateProjectForm({
  workspaceId,
  dictionary,
  onCreated,
}: {
  workspaceId: string
  dictionary: Dictionary
  onCreated: (project: ProjectItem) => void
}) {
  const copy = dictionary.knowledge
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (pending) return

    const form = event.currentTarget
    const data = new FormData(form)
    setPending(true)
    setError(null)
    setSuccess(false)

    try {
      const result = await apiRequest<{ project: ProjectItem }>(
        "/api/projects",
        {
          method: "POST",
          body: JSON.stringify({
            workspaceId,
            name: data.get("name"),
            slug: data.get("slug") || undefined,
            description: data.get("description") || undefined,
          }),
        },
      )
      form.reset()
      setSuccess(true)
      onCreated(result.project)
    } catch (requestError) {
      setError(
        knowledgeError(
          requestError instanceof KnowledgeApiError
            ? requestError.code
            : undefined,
          dictionary,
        ),
      )
    } finally {
      setPending(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      <div className="space-y-1.5">
        <label htmlFor="project-name" className="text-sm font-medium">
          {copy.projectName}
        </label>
        <input
          id="project-name"
          name="name"
          required
          minLength={2}
          maxLength={120}
          className={inputClassName}
        />
      </div>
      <div className="space-y-1.5">
        <label htmlFor="project-slug" className="text-sm font-medium">
          {copy.projectSlug}
        </label>
        <input
          id="project-slug"
          name="slug"
          minLength={2}
          maxLength={64}
          pattern="[a-z0-9]+(?:-[a-z0-9]+)*"
          dir="ltr"
          autoComplete="off"
          aria-describedby="project-slug-hint"
          className={cn(inputClassName, "text-left font-mono text-xs")}
        />
        <p id="project-slug-hint" className="text-muted-foreground text-xs">
          {copy.projectSlugHint}
        </p>
      </div>
      <div className="space-y-1.5">
        <label htmlFor="project-description" className="text-sm font-medium">
          {copy.projectDescription}
        </label>
        <textarea
          id="project-description"
          name="description"
          maxLength={1000}
          className={cn(inputClassName, "h-auto min-h-20 py-2")}
        />
      </div>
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
          {copy.projectCreated}
        </p>
      ) : null}
      <Button type="submit" disabled={pending} className="min-h-11 w-full">
        {pending ? dictionary.common.loading : copy.createProjectSubmit}
      </Button>
    </form>
  )
}

function CreateKnowledgeBaseForm({
  workspaceId,
  project,
  dictionary,
  onCreated,
}: {
  workspaceId: string
  project: ProjectItem
  dictionary: Dictionary
  onCreated: (knowledgeBase: KnowledgeBaseItem) => void
}) {
  const copy = dictionary.knowledge
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (pending) return

    const form = event.currentTarget
    const data = new FormData(form)
    setPending(true)
    setError(null)
    setSuccess(false)

    try {
      const result = await apiRequest<{ knowledgeBase: KnowledgeBaseItem }>(
        "/api/knowledge-bases",
        {
          method: "POST",
          body: JSON.stringify({
            workspaceId,
            projectId: project.id,
            name: data.get("name"),
            description: data.get("description") || undefined,
            language: data.get("language"),
          }),
        },
      )
      form.reset()
      setSuccess(true)
      onCreated(result.knowledgeBase)
    } catch (requestError) {
      setError(
        knowledgeError(
          requestError instanceof KnowledgeApiError
            ? requestError.code
            : undefined,
          dictionary,
        ),
      )
    } finally {
      setPending(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      <div className="space-y-1.5">
        <label htmlFor="knowledge-base-name" className="text-sm font-medium">
          {copy.knowledgeBaseName}
        </label>
        <input
          id="knowledge-base-name"
          name="name"
          required
          minLength={2}
          maxLength={120}
          className={inputClassName}
        />
      </div>
      <div className="space-y-1.5">
        <label
          htmlFor="knowledge-base-description"
          className="text-sm font-medium"
        >
          {copy.knowledgeBaseDescription}
        </label>
        <textarea
          id="knowledge-base-description"
          name="description"
          maxLength={1000}
          className={cn(inputClassName, "h-auto min-h-20 py-2")}
        />
      </div>
      <div className="space-y-1.5">
        <label
          htmlFor="knowledge-base-language"
          className="text-sm font-medium"
        >
          {copy.language}
        </label>
        <select
          id="knowledge-base-language"
          name="language"
          defaultValue="fa"
          className={inputClassName}
        >
          <option value="fa">{copy.persian}</option>
          <option value="en">{copy.english}</option>
        </select>
      </div>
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
          {copy.knowledgeBaseCreated}
        </p>
      ) : null}
      <Button type="submit" disabled={pending} className="min-h-11 w-full">
        {pending ? dictionary.common.loading : copy.createKnowledgeBaseSubmit}
      </Button>
    </form>
  )
}

export function LibraryStructure({
  workspaceId,
  projects,
  knowledgeBases,
  selectedProject,
  selectedKnowledgeBase,
  canWrite,
  dictionary,
  onProjectChange,
  onKnowledgeBaseChange,
  onProjectCreated,
  onKnowledgeBaseCreated,
}: {
  workspaceId: string
  projects: ProjectItem[]
  knowledgeBases: KnowledgeBaseItem[]
  selectedProject: ProjectItem | null
  selectedKnowledgeBase: KnowledgeBaseItem | null
  canWrite: boolean
  dictionary: Dictionary
  onProjectChange: (projectId: string) => void
  onKnowledgeBaseChange: (knowledgeBaseId: string) => void
  onProjectCreated: (project: ProjectItem) => void
  onKnowledgeBaseCreated: (knowledgeBase: KnowledgeBaseItem) => void
}) {
  const copy = dictionary.knowledge
  const projectKnowledgeBases = selectedProject
    ? knowledgeBases.filter(
        (knowledgeBase) => knowledgeBase.projectId === selectedProject.id,
      )
    : []

  return (
    <Card>
      <CardHeader>
        <CardTitle>{copy.knowledgeBase}</CardTitle>
        <CardDescription>{copy.createKnowledgeBaseDescription}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-5">
        <div className="space-y-1.5">
          <label htmlFor="library-project" className="text-sm font-medium">
            {copy.selectProject}
          </label>
          <select
            id="library-project"
            value={selectedProject?.id ?? ""}
            disabled={projects.length === 0}
            onChange={(event) => onProjectChange(event.target.value)}
            className={inputClassName}
          >
            {projects.length === 0 ? (
              <option value="">{copy.noProjects}</option>
            ) : null}
            {projects.map((project) => (
              <option key={project.id} value={project.id}>
                {project.name}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="library-knowledge-base"
            className="text-sm font-medium"
          >
            {copy.selectKnowledgeBase}
          </label>
          <select
            id="library-knowledge-base"
            value={selectedKnowledgeBase?.id ?? ""}
            disabled={!selectedProject || projectKnowledgeBases.length === 0}
            onChange={(event) => onKnowledgeBaseChange(event.target.value)}
            className={inputClassName}
          >
            {projectKnowledgeBases.length === 0 ? (
              <option value="">{copy.noKnowledgeBases}</option>
            ) : null}
            {projectKnowledgeBases.map((knowledgeBase) => (
              <option key={knowledgeBase.id} value={knowledgeBase.id}>
                {knowledgeBase.name}
              </option>
            ))}
          </select>
        </div>

        {projects.length === 0 ? (
          <p className="text-muted-foreground rounded-lg border border-dashed p-3 text-sm">
            {copy.noProjects}
          </p>
        ) : null}

        {canWrite ? (
          <div className="space-y-2 border-t pt-4">
            <details className="group rounded-lg border">
              <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 px-3 py-2 text-sm font-medium">
                {copy.createProject}
                <PlusIcon
                  className="text-muted-foreground size-4 transition-transform group-open:rotate-45"
                  aria-hidden="true"
                />
              </summary>
              <div className="border-t p-3">
                <p className="text-muted-foreground mb-3 text-xs">
                  {copy.createProjectDescription}
                </p>
                <CreateProjectForm
                  workspaceId={workspaceId}
                  dictionary={dictionary}
                  onCreated={onProjectCreated}
                />
              </div>
            </details>

            {selectedProject ? (
              <details className="group rounded-lg border">
                <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 px-3 py-2 text-sm font-medium">
                  {copy.createKnowledgeBase}
                  <PlusIcon
                    className="text-muted-foreground size-4 transition-transform group-open:rotate-45"
                    aria-hidden="true"
                  />
                </summary>
                <div className="border-t p-3">
                  <CreateKnowledgeBaseForm
                    key={selectedProject.id}
                    workspaceId={workspaceId}
                    project={selectedProject}
                    dictionary={dictionary}
                    onCreated={onKnowledgeBaseCreated}
                  />
                </div>
              </details>
            ) : null}
          </div>
        ) : null}
      </CardContent>
    </Card>
  )
}
