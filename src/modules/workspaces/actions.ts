"use server"

import { revalidatePath } from "next/cache"
import { ZodError } from "zod"
import { getDb } from "@/server/db/client"
import { AuthorizationError } from "@/server/authorization/permissions"
import { getSession } from "@/server/auth/session"
import { isLocale, type Locale } from "@/i18n/config"
import {
  acceptInvitation,
  createWorkspace,
  inviteMember,
  updateWorkspaceMember,
  WorkspaceError,
} from "@/modules/workspaces/service"

export type WorkspaceActionState = {
  status: "idle" | "success" | "error"
  code?: string
  invitationUrl?: string
  workspaceId?: string
}

function readLocale(value: FormDataEntryValue | null): Locale {
  return typeof value === "string" && isLocale(value) ? value : "fa"
}

function errorCode(error: unknown) {
  if (error instanceof ZodError) return "VALIDATION_ERROR"
  if (error instanceof WorkspaceError || error instanceof AuthorizationError) {
    return error.code
  }
  if (typeof error === "object" && error !== null && "code" in error) {
    if (error.code === "23505") return "WORKSPACE_SLUG_TAKEN"
  }
  return "GENERIC_ACTION_ERROR"
}

export async function createWorkspaceAction(
  _previousState: WorkspaceActionState,
  formData: FormData,
): Promise<WorkspaceActionState> {
  const session = await getSession()
  const locale = readLocale(formData.get("locale"))

  if (!session) {
    return { status: "error", code: "UNAUTHENTICATED" }
  }

  try {
    const workspace = await createWorkspace(getDb(), session.user.id, {
      name: String(formData.get("name") ?? ""),
      slug: String(formData.get("slug") ?? "") || undefined,
      locale,
    })

    revalidatePath(`/${locale}/workspace`)
    return { status: "success", workspaceId: workspace.id }
  } catch (error) {
    return { status: "error", code: errorCode(error) }
  }
}

export async function inviteMemberAction(
  _previousState: WorkspaceActionState,
  formData: FormData,
): Promise<WorkspaceActionState> {
  const session = await getSession()
  const locale = readLocale(formData.get("locale"))

  if (!session) {
    return { status: "error", code: "UNAUTHENTICATED" }
  }

  try {
    const { token } = await inviteMember(
      getDb(),
      session.user.id,
      String(formData.get("workspaceId") ?? ""),
      {
        email: String(formData.get("email") ?? ""),
        role: String(formData.get("role") ?? "member") as
          "admin" | "member" | "viewer",
      },
    )
    const appUrl = (
      process.env.APP_URL ??
      process.env.PRODUCTION_APP_URL ??
      "http://localhost:3000"
    ).replace(/\/$/, "")

    revalidatePath(`/${locale}/workspace`)
    return {
      status: "success",
      invitationUrl: `${appUrl}/${locale}/workspace/invitations/${token}`,
    }
  } catch (error) {
    return { status: "error", code: errorCode(error) }
  }
}

export async function updateMemberAction(
  _previousState: WorkspaceActionState,
  formData: FormData,
): Promise<WorkspaceActionState> {
  const session = await getSession()
  const locale = readLocale(formData.get("locale"))

  if (!session) {
    return { status: "error", code: "UNAUTHENTICATED" }
  }

  try {
    await updateWorkspaceMember(
      getDb(),
      session.user.id,
      String(formData.get("workspaceId") ?? ""),
      String(formData.get("memberId") ?? ""),
      {
        role: String(formData.get("role") ?? "member") as
          "admin" | "member" | "viewer",
        status: String(formData.get("status") ?? "active") as
          "active" | "suspended",
      },
    )

    revalidatePath(`/${locale}/workspace`)
    return { status: "success" }
  } catch (error) {
    return { status: "error", code: errorCode(error) }
  }
}

export async function acceptInvitationAction(
  _previousState: WorkspaceActionState,
  formData: FormData,
): Promise<WorkspaceActionState> {
  const session = await getSession()
  const locale = readLocale(formData.get("locale"))

  if (!session) {
    return { status: "error", code: "UNAUTHENTICATED" }
  }

  try {
    const workspace = await acceptInvitation(
      getDb(),
      session.user,
      String(formData.get("token") ?? ""),
    )
    revalidatePath(`/${locale}/workspace`)
    return { status: "success", workspaceId: workspace.id }
  } catch (error) {
    return { status: "error", code: errorCode(error) }
  }
}
