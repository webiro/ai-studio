"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { ArrowLeftIcon, CompassIcon } from "lucide-react"
import { buttonVariants } from "@/components/ui/button"
import { getDictionary } from "@/i18n"
import { isLocale } from "@/i18n/config"

export default function LocaleNotFound() {
  const pathname = usePathname()
  const segment = pathname.split("/")[1] ?? "fa"
  const locale = isLocale(segment) ? segment : "fa"
  const dictionary = getDictionary(locale)

  return (
    <section className="flex min-h-[60vh] items-center justify-center">
      <div className="max-w-md text-center">
        <div className="bg-card text-primary mx-auto mb-5 flex size-14 items-center justify-center rounded-2xl border">
          <CompassIcon className="size-6" />
        </div>
        <h1 className="text-2xl font-semibold">{dictionary.notFound.title}</h1>
        <p className="text-muted-foreground mt-3 text-sm leading-7">
          {dictionary.notFound.description}
        </p>
        <Link
          href={`/${locale}`}
          className={buttonVariants({ className: "mt-6 gap-2" })}
        >
          <ArrowLeftIcon className="size-4 rtl:rotate-180" />
          {dictionary.notFound.backHome}
        </Link>
      </div>
    </section>
  )
}
