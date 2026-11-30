import { notFound } from "next/navigation"
import { AuthForm } from "@/components/auth/auth-form"
import { getDictionary } from "@/i18n"
import { isLocale } from "@/i18n/config"

type ForgotPasswordPageProps = {
  params: Promise<{ locale: string }>
}

export default async function ForgotPasswordPage({
  params,
}: ForgotPasswordPageProps) {
  const { locale } = await params

  if (!isLocale(locale)) {
    notFound()
  }

  return (
    <AuthForm
      mode="forgot-password"
      locale={locale}
      dictionary={getDictionary(locale)}
    />
  )
}
