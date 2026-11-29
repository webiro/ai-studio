import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { AppShell } from "@/components/layout/app-shell"
import { getDictionary } from "@/i18n"
import { isLocale } from "@/i18n/config"

type LocaleLayoutProps = {
  children: React.ReactNode
  params: Promise<{ locale: string }>
}

export async function generateMetadata({
  params,
}: LocaleLayoutProps): Promise<Metadata> {
  const { locale } = await params
  const dictionary = getDictionary(isLocale(locale) ? locale : "fa")

  return {
    title: dictionary.meta.title,
    description: dictionary.meta.description,
  }
}

export default async function LocaleLayout({
  children,
  params,
}: LocaleLayoutProps) {
  const { locale } = await params

  if (!isLocale(locale)) {
    notFound()
  }

  const dictionary = getDictionary(locale)

  return (
    <AppShell locale={locale} dictionary={dictionary}>
      {children}
    </AppShell>
  )
}
