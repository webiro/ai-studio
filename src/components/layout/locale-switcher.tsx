"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { LanguagesIcon } from "lucide-react"
import { buttonVariants } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { getOtherLocale, type Locale } from "@/i18n/config"
import type { Dictionary } from "@/i18n"

export function LocaleSwitcher({
  locale,
  dictionary,
}: {
  locale: Locale
  dictionary: Dictionary
}) {
  const pathname = usePathname()
  const otherLocale = getOtherLocale(locale)
  const segments = pathname.split("/")
  segments[1] = otherLocale
  const href = segments.join("/") || `/${otherLocale}`
  const label =
    locale === "fa"
      ? dictionary.common.languageEn
      : dictionary.common.languageFa

  return (
    <Link
      href={href}
      className={cn(
        buttonVariants({ variant: "ghost", size: "sm" }),
        "gap-2 px-2",
      )}
      aria-label={label}
      title={label}
    >
      <LanguagesIcon className="size-4" />
      <span className="hidden sm:inline">{label}</span>
    </Link>
  )
}
