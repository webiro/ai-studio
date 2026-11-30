import { notFound } from "next/navigation"
import { AuthForm } from "@/components/auth/auth-form"
import { getDictionary } from "@/i18n"
import { isLocale } from "@/i18n/config"

type SignInPageProps = {
  params: Promise<{ locale: string }>
  searchParams: Promise<{ verified?: string; next?: string }>
}

export default async function SignInPage({
  params,
  searchParams,
}: SignInPageProps) {
  const { locale } = await params

  if (!isLocale(locale)) {
    notFound()
  }

  const { verified, next } = await searchParams
  const redirectTo =
    typeof next === "string" &&
    next.startsWith(`/${locale}/`) &&
    !next.startsWith(`/${locale}/sign-in`)
      ? next
      : undefined

  return (
    <AuthForm
      mode="sign-in"
      locale={locale}
      dictionary={getDictionary(locale)}
      verified={verified === "1"}
      redirectTo={redirectTo}
    />
  )
}
