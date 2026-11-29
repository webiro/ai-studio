import { notFound } from "next/navigation"
import { DashboardOverview } from "@/components/dashboard/dashboard-overview"
import { getDictionary } from "@/i18n"
import { isLocale } from "@/i18n/config"

type LocalePageProps = {
  params: Promise<{ locale: string }>
}

export default async function LocalePage({ params }: LocalePageProps) {
  const { locale } = await params

  if (!isLocale(locale)) {
    notFound()
  }

  return (
    <DashboardOverview dictionary={getDictionary(locale)} locale={locale} />
  )
}
