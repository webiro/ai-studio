import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { KnowledgeManager } from "@/components/knowledge/knowledge-manager"
import { getDictionary } from "@/i18n"
import { isLocale } from "@/i18n/config"
import { listKnowledgeLibrary } from "@/modules/documents/service"
import { listWorkspacesForUser } from "@/modules/workspaces/service"
import { requireUser } from "@/server/auth/session"
import { getDb } from "@/server/db/client"

type KnowledgePageProps = {
  params: Promise<{ locale: string }>
  searchParams: Promise<{
    workspace?: string
    project?: string
    knowledgeBase?: string
  }>
}

export async function generateMetadata({
  params,
}: KnowledgePageProps): Promise<Metadata> {
  const { locale } = await params
  const dictionary = getDictionary(isLocale(locale) ? locale : "fa")
  return { title: dictionary.knowledge.title }
}

export default async function KnowledgePage({
  params,
  searchParams,
}: KnowledgePageProps) {
  const { locale } = await params

  if (!isLocale(locale)) {
    notFound()
  }

  const user = await requireUser(locale)
  const db = getDb()
  const workspaces = await listWorkspacesForUser(db, user.id)
  const query = await searchParams
  const selected =
    workspaces.find((item) => item.workspace.id === query.workspace) ??
    workspaces[0] ??
    null
  const library = selected
    ? await listKnowledgeLibrary(db, user.id, selected.workspace.id)
    : { projects: [], knowledgeBases: [], documents: [] }
  const initialProjectId = library.projects.some(
    (project) => project.id === query.project,
  )
    ? query.project
    : undefined
  const initialKnowledgeBaseId = library.knowledgeBases.some(
    (knowledgeBase) =>
      knowledgeBase.id === query.knowledgeBase &&
      (!initialProjectId || knowledgeBase.projectId === initialProjectId),
  )
    ? query.knowledgeBase
    : undefined

  return (
    <KnowledgeManager
      locale={locale}
      dictionary={getDictionary(locale)}
      workspaces={workspaces.map((item) => ({
        id: item.workspace.id,
        name: item.workspace.name,
        slug: item.workspace.slug,
        role: item.role,
      }))}
      selectedWorkspace={
        selected
          ? {
              id: selected.workspace.id,
              name: selected.workspace.name,
              slug: selected.workspace.slug,
              role: selected.role,
            }
          : null
      }
      projects={library.projects.map((project) => ({
        id: project.id,
        name: project.name,
        slug: project.slug,
        description: project.description,
      }))}
      knowledgeBases={library.knowledgeBases.map((knowledgeBase) => ({
        id: knowledgeBase.id,
        projectId: knowledgeBase.projectId,
        name: knowledgeBase.name,
        description: knowledgeBase.description,
        language: knowledgeBase.language,
      }))}
      documents={library.documents.map((document) => ({
        id: document.id,
        projectId: document.projectId,
        knowledgeBaseId: document.knowledgeBaseId,
        originalName: document.originalName,
        extension: document.extension,
        fileSize: document.fileSize,
        status: document.status,
        version: document.version,
        pageCount: document.pageCount,
        chunkCount: document.chunkCount,
        errorCode: document.errorCode,
        createdAt: document.createdAt.toISOString(),
      }))}
      initialProjectId={initialProjectId}
      initialKnowledgeBaseId={initialKnowledgeBaseId}
    />
  )
}
