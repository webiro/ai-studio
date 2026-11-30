"use client"

import { useLayoutEffect, type ReactNode } from "react"
import { BrandMark } from "@/components/brand-mark"
import { LocaleSwitcher } from "@/components/layout/locale-switcher"
import { ThemeToggle } from "@/components/layout/theme-toggle"
import type { Dictionary } from "@/i18n"
import type { Locale } from "@/i18n/config"

export function AuthShell({
  children,
  locale,
  dictionary,
}: {
  children: ReactNode
  locale: Locale
  dictionary: Dictionary
}) {
  useLayoutEffect(() => {
    document.documentElement.lang = locale
    document.documentElement.dir = locale === "fa" ? "rtl" : "ltr"
  }, [locale])

  return (
    <div className="bg-background min-h-svh">
      <header className="mx-auto flex w-full max-w-6xl items-center gap-3 px-4 py-5 sm:px-6">
        <BrandMark className="text-primary size-9 shrink-0" />
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold">
            {dictionary.brand.name}
          </p>
          <p className="text-muted-foreground truncate text-xs">
            {dictionary.brand.product}
          </p>
        </div>
        <div className="ms-auto flex items-center gap-1.5">
          <LocaleSwitcher locale={locale} dictionary={dictionary} />
          <ThemeToggle dictionary={dictionary} />
        </div>
      </header>

      <main className="flex min-h-[calc(100svh-10rem)] items-center justify-center px-4 py-10 sm:px-6">
        <div className="w-full max-w-md">{children}</div>
      </main>

      <footer className="text-muted-foreground mx-auto flex w-full max-w-6xl items-center justify-center gap-2 px-4 py-6 text-xs sm:px-6">
        <span>{dictionary.common.domain}</span>
        <span dir="ltr" className="font-mono">
          studio.webiro.ir
        </span>
      </footer>
    </div>
  )
}
