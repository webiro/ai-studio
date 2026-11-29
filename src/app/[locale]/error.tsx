"use client"

import { usePathname } from "next/navigation"
import { RefreshCwIcon, TriangleAlertIcon } from "lucide-react"
import { Button } from "@/components/ui/button"
import { getDictionary } from "@/i18n"
import { isLocale } from "@/i18n/config"

export default function LocaleError({
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  const pathname = usePathname()
  const segment = pathname.split("/")[1] ?? "fa"
  const locale = isLocale(segment) ? segment : "fa"
  const dictionary = getDictionary(locale)

  return (
    <section className="flex min-h-[60vh] items-center justify-center">
      <div className="max-w-md text-center">
        <div className="bg-card text-destructive mx-auto mb-5 flex size-14 items-center justify-center rounded-2xl border">
          <TriangleAlertIcon className="size-6" />
        </div>
        <h1 className="text-2xl font-semibold">{dictionary.error.title}</h1>
        <p className="text-muted-foreground mt-3 text-sm leading-7">
          {dictionary.error.description}
        </p>
        <Button className="mt-6 gap-2" onClick={reset}>
          <RefreshCwIcon className="size-4" />
          {dictionary.error.retry}
        </Button>
      </div>
    </section>
  )
}
