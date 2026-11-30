import { notFound } from "next/navigation"
import { WorkspaceManager } from "@/components/workspace/workspace-manager"
import { getDictionary } from "@/i18n"
import { isLocale } from "@/i18n/config"
import { requireUser } from "@/server/auth/session"
import { getDb } from "@/server/db/client"
import {
  listWorkspaceMembers,
  listWorkspacesForUser,
} from "@/modules/workspaces/service"

type WorkspacePageProps = {
  params: Promise<{ locale: string }>
  searchParams: Promise<{ workspace?: string }>
}

export default async function WorkspacePage({
  params,
  searchParams,
}: WorkspacePageProps) {
  const { locale } = await params

  if (!isLocale(locale)) {
    notFound()
  }

  const user = await requireUser(locale)
  const db = getDb()
  const workspaces = await listWorkspacesForUser(db, user.id)
  const { workspace: requestedWorkspaceId } = await searchParams
  const selected =
    workspaces.find((item) => item.workspace.id === requestedWorkspaceId) ??
    workspaces[0] ??
    null
  const members = selected
    ? await listWorkspaceMembers(db, user.id, selected.workspace.id)
    : []

  return (
    <WorkspaceManager
      locale={locale}
      dictionary={getDictionary(locale)}
      currentUserId={user.id}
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
      members={members.map((member) => ({
        id: member.id,
        userId: member.userId,
        name: member.name,
        email: member.email,
        role: member.role,
        status: member.status,
      }))}
    />
  )
}
