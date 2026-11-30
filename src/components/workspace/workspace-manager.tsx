"use client"

import { useActionState, useState, useTransition } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { CheckIcon, CopyIcon, LogOutIcon } from "lucide-react"
import { authClient } from "@/lib/auth/client"
import { Badge } from "@/components/ui/badge"
import { Button, buttonVariants } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import type { Dictionary } from "@/i18n"
import type { Locale } from "@/i18n/config"
import {
  acceptInvitationAction,
  createWorkspaceAction,
  inviteMemberAction,
  updateMemberAction,
  type WorkspaceActionState,
} from "@/modules/workspaces/actions"
import { cn } from "@/lib/utils"

const initialState: WorkspaceActionState = { status: "idle" }
const inputClassName =
  "border-input bg-background text-foreground h-10 w-full rounded-lg border px-3 text-sm outline-none transition-colors focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-50"

type WorkspaceItem = {
  id: string
  name: string
  slug: string
  role: "owner" | "admin" | "member" | "viewer"
}

type MemberItem = {
  id: string
  userId: string
  name: string
  email: string
  role: "owner" | "admin" | "member" | "viewer"
  status: "active" | "suspended"
}

function errorMessage(code: string | undefined, dictionary: Dictionary) {
  const copy = dictionary.workspace
  switch (code) {
    case "VALIDATION_ERROR":
      return copy.validationError
    case "WORKSPACE_SLUG_TAKEN":
      return copy.slugTaken
    case "WORKSPACE_MEMBER_ALREADY_EXISTS":
      return copy.memberAlreadyExists
    case "WORKSPACE_PERMISSION_DENIED":
    case "WORKSPACE_ACCESS_DENIED":
      return copy.accessDenied
    case "WORKSPACE_MEMBER_NOT_MANAGEABLE":
      return copy.memberNotManageable
    case "WORKSPACE_SELF_UPDATE_FORBIDDEN":
      return copy.selfUpdateForbidden
    case "WORKSPACE_ADMIN_ROLE_FORBIDDEN":
      return copy.adminRoleForbidden
    case "INVITATION_NOT_FOUND":
    case "INVITATION_INVALID":
      return copy.invitationInvalid
    case "INVITATION_EMAIL_MISMATCH":
      return copy.invitationEmailMismatch
    case "WORKSPACE_UNAVAILABLE":
      return copy.invitationUnavailable
    case "UNAUTHENTICATED":
      return copy.signInToAccept
    default:
      return copy.genericActionError
  }
}

function FormStatus({
  state,
  dictionary,
  success,
}: {
  state: WorkspaceActionState
  dictionary: Dictionary
  success?: string
}) {
  if (state.status === "error") {
    return (
      <p role="alert" className="text-destructive text-sm">
        {errorMessage(state.code, dictionary)}
      </p>
    )
  }

  if (state.status === "success" && success) {
    return (
      <p
        role="status"
        className="text-success flex items-center gap-1.5 text-sm"
      >
        <CheckIcon className="size-4" aria-hidden="true" />
        {success}
      </p>
    )
  }

  return null
}

function CreateWorkspaceForm({
  locale,
  dictionary,
}: {
  locale: Locale
  dictionary: Dictionary
}) {
  const [state, formAction, pending] = useActionState(
    createWorkspaceAction,
    initialState,
  )
  const copy = dictionary.workspace

  return (
    <Card>
      <CardHeader>
        <CardTitle>{copy.createTitle}</CardTitle>
        <CardDescription>{copy.createDescription}</CardDescription>
      </CardHeader>
      <CardContent>
        <form action={formAction} className="space-y-4">
          <input type="hidden" name="locale" value={locale} />
          <div className="space-y-2">
            <label htmlFor="workspace-name" className="text-sm font-medium">
              {copy.name}
            </label>
            <input
              id="workspace-name"
              name="name"
              required
              minLength={2}
              maxLength={120}
              autoComplete="organization"
              className={inputClassName}
            />
          </div>
          <div className="space-y-2">
            <label htmlFor="workspace-slug" className="text-sm font-medium">
              {copy.slug}
            </label>
            <input
              id="workspace-slug"
              name="slug"
              required
              minLength={2}
              maxLength={64}
              pattern="[a-z0-9]+(?:-[a-z0-9]+)*"
              dir="ltr"
              autoComplete="off"
              aria-describedby="workspace-slug-hint"
              className={cn(inputClassName, "text-left font-mono")}
            />
            <p
              id="workspace-slug-hint"
              className="text-muted-foreground text-xs"
            >
              {copy.slugHint}
            </p>
          </div>
          <FormStatus
            state={state}
            dictionary={dictionary}
            success={copy.createSuccess}
          />
          <Button type="submit" disabled={pending} className="w-full">
            {pending ? dictionary.common.loading : copy.createSubmit}
          </Button>
        </form>
      </CardContent>
    </Card>
  )
}

function InviteMemberForm({
  locale,
  workspaceId,
  actorRole,
  dictionary,
}: {
  locale: Locale
  workspaceId: string
  actorRole: WorkspaceItem["role"]
  dictionary: Dictionary
}) {
  const [state, formAction, pending] = useActionState(
    inviteMemberAction,
    initialState,
  )
  const [copied, setCopied] = useState(false)
  const copy = dictionary.workspace

  async function copyInvitation() {
    if (!state.invitationUrl) return
    await navigator.clipboard.writeText(state.invitationUrl)
    setCopied(true)
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>{copy.inviteTitle}</CardTitle>
        <CardDescription>{copy.inviteDescription}</CardDescription>
      </CardHeader>
      <CardContent>
        <form action={formAction} className="space-y-4">
          <input type="hidden" name="locale" value={locale} />
          <input type="hidden" name="workspaceId" value={workspaceId} />
          <div className="space-y-2">
            <label htmlFor="invite-email" className="text-sm font-medium">
              {copy.inviteEmail}
            </label>
            <input
              id="invite-email"
              name="email"
              type="email"
              inputMode="email"
              autoComplete="email"
              required
              maxLength={254}
              dir="ltr"
              className={inputClassName}
            />
          </div>
          <div className="space-y-2">
            <label htmlFor="invite-role" className="text-sm font-medium">
              {copy.role}
            </label>
            <select
              id="invite-role"
              name="role"
              defaultValue="member"
              className={inputClassName}
            >
              {actorRole === "owner" ? (
                <option value="admin">{copy.admin}</option>
              ) : null}
              <option value="member">{copy.memberRole}</option>
              <option value="viewer">{copy.viewer}</option>
            </select>
          </div>
          <FormStatus
            state={state}
            dictionary={dictionary}
            success={copy.inviteCreated}
          />
          {state.invitationUrl ? (
            <div className="space-y-2">
              <label htmlFor="invitation-link" className="text-sm font-medium">
                {copy.inviteLinkLabel}
              </label>
              <div className="flex gap-2">
                <input
                  id="invitation-link"
                  readOnly
                  value={state.invitationUrl}
                  dir="ltr"
                  className={cn(inputClassName, "font-mono text-xs")}
                />
                <Button
                  type="button"
                  variant="outline"
                  onClick={copyInvitation}
                  aria-label={dictionary.common.copy}
                >
                  {copied ? (
                    <CheckIcon className="size-4" />
                  ) : (
                    <CopyIcon className="size-4" />
                  )}
                </Button>
              </div>
              {copied ? (
                <p role="status" className="text-success text-xs">
                  {dictionary.common.copied}
                </p>
              ) : null}
            </div>
          ) : null}
          <Button type="submit" disabled={pending} className="w-full">
            {pending ? dictionary.common.loading : copy.inviteSubmit}
          </Button>
        </form>
      </CardContent>
    </Card>
  )
}

function MemberRow({
  member,
  locale,
  workspaceId,
  currentUserId,
  actorRole,
  dictionary,
}: {
  member: MemberItem
  locale: Locale
  workspaceId: string
  currentUserId: string
  actorRole: WorkspaceItem["role"]
  dictionary: Dictionary
}) {
  const [state, formAction, pending] = useActionState(
    updateMemberAction,
    initialState,
  )
  const copy = dictionary.workspace
  const manageable =
    member.role !== "owner" &&
    member.userId !== currentUserId &&
    (actorRole === "owner" ||
      (actorRole === "admin" && member.role !== "admin"))

  if (!manageable) {
    return (
      <tr className="border-t">
        <td className="py-3">
          <p className="font-medium">{member.name}</p>
          <p className="text-muted-foreground text-xs" dir="ltr">
            {member.email}
          </p>
        </td>
        <td className="py-3">
          <Badge variant="outline">{copy[member.role]}</Badge>
        </td>
        <td className="text-muted-foreground py-3 text-sm">
          {member.status === "active" ? copy.active : copy.suspended}
        </td>
        <td className="py-3" />
      </tr>
    )
  }

  return (
    <tr className="border-t align-top">
      <td className="py-3">
        <p className="font-medium">{member.name}</p>
        <p className="text-muted-foreground text-xs" dir="ltr">
          {member.email}
        </p>
        <div className="mt-2 max-w-sm">
          <FormStatus
            state={state}
            dictionary={dictionary}
            success={copy.memberUpdated}
          />
        </div>
      </td>
      <td className="py-3">
        <form action={formAction} className="flex flex-wrap items-end gap-2">
          <input type="hidden" name="locale" value={locale} />
          <input type="hidden" name="workspaceId" value={workspaceId} />
          <input type="hidden" name="memberId" value={member.id} />
          <div className="space-y-1">
            <label
              htmlFor={`role-${member.id}`}
              className="text-muted-foreground text-xs"
            >
              {copy.role}
            </label>
            <select
              id={`role-${member.id}`}
              name="role"
              defaultValue={member.role}
              className={cn(inputClassName, "h-9 w-32")}
            >
              {actorRole === "owner" ? (
                <option value="admin">{copy.admin}</option>
              ) : null}
              <option value="member">{copy.memberRole}</option>
              <option value="viewer">{copy.viewer}</option>
            </select>
          </div>
          <div className="space-y-1">
            <label
              htmlFor={`status-${member.id}`}
              className="text-muted-foreground text-xs"
            >
              {copy.status}
            </label>
            <select
              id={`status-${member.id}`}
              name="status"
              defaultValue={member.status}
              className={cn(inputClassName, "h-9 w-28")}
            >
              <option value="active">{copy.active}</option>
              <option value="suspended">{copy.suspended}</option>
            </select>
          </div>
          <Button
            type="submit"
            variant="outline"
            disabled={pending}
            className="h-9"
          >
            {pending ? dictionary.common.loading : copy.saveMember}
          </Button>
        </form>
      </td>
      <td className="py-3" />
      <td className="py-3" />
    </tr>
  )
}

function SignOutButton({
  locale,
  dictionary,
}: {
  locale: Locale
  dictionary: Dictionary
}) {
  const router = useRouter()
  const [pending, startTransition] = useTransition()

  function signOut() {
    startTransition(async () => {
      await authClient.signOut()
      router.replace(`/${locale}/sign-in`)
      router.refresh()
    })
  }

  return (
    <Button type="button" variant="ghost" onClick={signOut} disabled={pending}>
      <LogOutIcon className="size-4" aria-hidden="true" />
      {pending ? dictionary.common.loading : dictionary.common.signOut}
    </Button>
  )
}

export function WorkspaceManager({
  locale,
  dictionary,
  currentUserId,
  workspaces,
  selectedWorkspace,
  members,
}: {
  locale: Locale
  dictionary: Dictionary
  currentUserId: string
  workspaces: WorkspaceItem[]
  selectedWorkspace: WorkspaceItem | null
  members: MemberItem[]
}) {
  const copy = dictionary.workspace
  const canManageMembers =
    selectedWorkspace?.role === "owner" || selectedWorkspace?.role === "admin"

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">
            {copy.title}
          </h1>
          <p className="text-muted-foreground mt-1 text-sm">
            {copy.description}
          </p>
        </div>
        <SignOutButton locale={locale} dictionary={dictionary} />
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>{copy.workspacesTitle}</CardTitle>
            </CardHeader>
            <CardContent>
              {workspaces.length === 0 ? (
                <div className="rounded-lg border border-dashed p-6 text-center">
                  <p className="font-medium">{copy.emptyTitle}</p>
                  <p className="text-muted-foreground mt-1 text-sm">
                    {copy.emptyDescription}
                  </p>
                </div>
              ) : (
                <nav
                  aria-label={copy.workspacesTitle}
                  className="grid gap-2 sm:grid-cols-2"
                >
                  {workspaces.map((workspace) => {
                    const active = workspace.id === selectedWorkspace?.id
                    return (
                      <Link
                        key={workspace.id}
                        href={`/${locale}/workspace?workspace=${workspace.id}`}
                        aria-current={active ? "page" : undefined}
                        className={cn(
                          "focus-visible:ring-ring/50 rounded-lg border p-3 transition-colors focus-visible:ring-3 focus-visible:outline-none",
                          active
                            ? "border-primary/40 bg-primary/5"
                            : "hover:bg-muted/50",
                        )}
                      >
                        <p className="font-medium">{workspace.name}</p>
                        <div className="mt-2 flex items-center justify-between gap-2">
                          <span
                            className="text-muted-foreground font-mono text-xs"
                            dir="ltr"
                          >
                            {workspace.slug}
                          </span>
                          <Badge variant="outline">
                            {copy[workspace.role]}
                          </Badge>
                        </div>
                      </Link>
                    )
                  })}
                </nav>
              )}
            </CardContent>
          </Card>

          {selectedWorkspace ? (
            <Card>
              <CardHeader>
                <CardTitle>{copy.membersTitle}</CardTitle>
                <CardDescription>{copy.membersDescription}</CardDescription>
              </CardHeader>
              <CardContent>
                {members.length === 0 ? (
                  <p className="text-muted-foreground text-sm">
                    {copy.noMembers}
                  </p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[40rem] text-start text-sm">
                      <thead>
                        <tr className="text-muted-foreground text-start text-xs">
                          <th className="pb-2 text-start font-medium">
                            {copy.member}
                          </th>
                          <th className="pb-2 text-start font-medium">
                            {copy.role}
                          </th>
                          <th className="pb-2 text-start font-medium">
                            {copy.status}
                          </th>
                          <th className="pb-2" />
                        </tr>
                      </thead>
                      <tbody>
                        {members.map((member) => (
                          <MemberRow
                            key={`${member.id}-${member.role}-${member.status}`}
                            member={member}
                            locale={locale}
                            workspaceId={selectedWorkspace.id}
                            currentUserId={currentUserId}
                            actorRole={selectedWorkspace.role}
                            dictionary={dictionary}
                          />
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </CardContent>
            </Card>
          ) : null}
        </div>

        <div className="space-y-6">
          <CreateWorkspaceForm locale={locale} dictionary={dictionary} />
          {selectedWorkspace && canManageMembers ? (
            <InviteMemberForm
              locale={locale}
              workspaceId={selectedWorkspace.id}
              actorRole={selectedWorkspace.role}
              dictionary={dictionary}
            />
          ) : null}
        </div>
      </div>
    </div>
  )
}

export function InvitationAcceptance({
  locale,
  dictionary,
  token,
  workspaceName,
  email,
  expiresAt,
}: {
  locale: Locale
  dictionary: Dictionary
  token: string
  workspaceName: string
  email: string
  expiresAt: string
}) {
  const [state, formAction, pending] = useActionState(
    acceptInvitationAction,
    initialState,
  )
  const copy = dictionary.workspace

  return (
    <Card>
      <CardHeader>
        <CardTitle>{copy.invitationTitle}</CardTitle>
        <CardDescription>{copy.invitationDescription}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <dl className="space-y-3 text-sm">
          <div>
            <dt className="text-muted-foreground">{copy.selectedWorkspace}</dt>
            <dd className="font-medium">{workspaceName}</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">{copy.invitationFor}</dt>
            <dd dir="ltr" className="font-mono text-xs">
              {email}
            </dd>
          </div>
          <div>
            <dt className="text-muted-foreground">{copy.invitationExpires}</dt>
            <dd>{expiresAt}</dd>
          </div>
        </dl>
        {state.status === "success" ? (
          <div className="space-y-3">
            <p
              role="status"
              className="text-success flex items-center gap-1.5 text-sm"
            >
              <CheckIcon className="size-4" aria-hidden="true" />
              {copy.acceptSuccess}
            </p>
            <Link
              href={`/${locale}/workspace${state.workspaceId ? `?workspace=${state.workspaceId}` : ""}`}
              className={buttonVariants({ className: "w-full" })}
            >
              {copy.openWorkspace}
            </Link>
          </div>
        ) : (
          <form action={formAction} className="space-y-4">
            <input type="hidden" name="locale" value={locale} />
            <input type="hidden" name="token" value={token} />
            <FormStatus state={state} dictionary={dictionary} />
            <Button type="submit" disabled={pending} className="w-full">
              {pending ? dictionary.common.loading : copy.acceptInvitation}
            </Button>
          </form>
        )}
      </CardContent>
    </Card>
  )
}
