import { notFound } from "next/navigation"
import { AuthForm } from "@/components/auth/auth-form"
import { getDictionary } from "@/i18n"
import { isLocale } from "@/i18n/config"

type ResetPasswordPageProps = {
  params: Promise<{ locale: string }>
  searchParams: Promise<{ token?: string }>
}

export default async function ResetPasswordPage({
  params,
  searchParams,
}: ResetPasswordPageProps) {
  const { locale } = await params

  if (!isLocale(locale)) {
    notFound()
  }

  const { token } = await searchParams

  return (
    <AuthForm
      mode="reset-password"
      locale={locale}
      dictionary={getDictionary(locale)}
      token={token}
    />
  )
}
