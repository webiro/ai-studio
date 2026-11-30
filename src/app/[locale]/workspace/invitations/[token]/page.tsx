import Link from "next/link"
import { notFound } from "next/navigation"
import { InvitationAcceptance } from "@/components/workspace/workspace-manager"
import { buttonVariants } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { getDictionary } from "@/i18n"
import { isLocale } from "@/i18n/config"
import { getSession } from "@/server/auth/session"
import { getDb } from "@/server/db/client"
import { getInvitationByToken } from "@/modules/workspaces/service"

type InvitationPageProps = {
  params: Promise<{ locale: string; token: string }>
}

export default async function InvitationPage({ params }: InvitationPageProps) {
  const { locale, token } = await params

  if (!isLocale(locale)) {
    notFound()
  }

  const dictionary = getDictionary(locale)
  const copy = dictionary.workspace
  const session = await getSession()

  if (!session) {
    const invitationPath = `/${locale}/workspace/invitations/${token}`
    return (
      <Card>
        <CardHeader>
          <CardTitle>{copy.invitationTitle}</CardTitle>
          <CardDescription>{copy.signInToAccept}</CardDescription>
        </CardHeader>
        <CardContent>
          <Link
            href={`/${locale}/sign-in?next=${encodeURIComponent(invitationPath)}`}
            className={buttonVariants({ className: "w-full" })}
          >
            {dictionary.auth.signIn}
          </Link>
        </CardContent>
      </Card>
    )
  }

  const result = await getInvitationByToken(getDb(), token)
  const invalid =
    !result ||
    result.invitation.status !== "pending" ||
    result.isExpired ||
    !result.workspace.isActive ||
    result.workspace.deletedAt

  if (!result || invalid) {
    const message = !result
      ? copy.invitationInvalid
      : result.invitation.status !== "pending" || result.isExpired
        ? copy.invitationExpired
        : copy.invitationUnavailable

    return (
      <Card>
        <CardHeader>
          <CardTitle>{copy.invitationTitle}</CardTitle>
          <CardDescription>{message}</CardDescription>
        </CardHeader>
        <CardContent>
          <Link
            href={`/${locale}/workspace`}
            className={buttonVariants({
              variant: "outline",
              className: "w-full",
            })}
          >
            {copy.openWorkspace}
          </Link>
        </CardContent>
      </Card>
    )
  }

  const emailMismatch =
    result.invitation.email !== session.user.email.trim().toLowerCase()

  return (
    <div className="mx-auto w-full max-w-lg">
      <InvitationAcceptance
        locale={locale}
        dictionary={dictionary}
        token={token}
        workspaceName={result.workspace.name}
        email={result.invitation.email}
        expiresAt={new Intl.DateTimeFormat(
          locale === "fa" ? "fa-IR" : "en-US",
          {
            dateStyle: "medium",
            timeStyle: "short",
            timeZone: "Asia/Tehran",
          },
        ).format(result.invitation.expiresAt)}
      />
      {emailMismatch ? (
        <p role="alert" className="text-destructive mt-3 text-sm">
          {copy.invitationEmailMismatch}
        </p>
      ) : null}
    </div>
  )
}
