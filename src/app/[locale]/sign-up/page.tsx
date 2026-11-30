import { notFound } from "next/navigation"
import { AuthForm } from "@/components/auth/auth-form"
import { getDictionary } from "@/i18n"
import { isLocale } from "@/i18n/config"

type SignUpPageProps = {
  params: Promise<{ locale: string }>
}

export default async function SignUpPage({ params }: SignUpPageProps) {
  const { locale } = await params

  if (!isLocale(locale)) {
    notFound()
  }

  return (
    <AuthForm
      mode="sign-up"
      locale={locale}
      dictionary={getDictionary(locale)}
    />
  )
}
