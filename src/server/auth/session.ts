import "server-only"

import { headers } from "next/headers"
import { redirect } from "next/navigation"
import { cache } from "react"
import type { Locale } from "@/i18n/config"
import { isAccountActive } from "./policy"

export const getSession = cache(async () => {
  const { auth } = await import("./config")
  const session = await auth.api.getSession({ headers: await headers() })
  return session && isAccountActive(session.user) ? session : null
})

export async function requireUser(locale: Locale) {
  const session = await getSession()

  if (!session) {
    redirect(`/${locale}/sign-in`)
  }

  return session.user
}
