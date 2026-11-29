"use client"

import { LoaderCircleIcon, RefreshCwIcon } from "lucide-react"
import { useHealth } from "@/components/dashboard/health-provider"
import { cn } from "@/lib/utils"
import type { Dictionary } from "@/i18n"

export function HealthIndicator({
  dictionary,
  locale,
}: {
  dictionary: Dictionary
  locale: "fa" | "en"
}) {
  const { status, latency, refresh } = useHealth()
  const label =
    status === "healthy"
      ? dictionary.health.healthy
      : status === "unavailable"
        ? dictionary.health.unavailable
        : dictionary.health.checking
  const numberFormat = new Intl.NumberFormat(
    locale === "fa" ? "fa-IR" : "en-US",
  )

  return (
    <div
      className="bg-card text-muted-foreground hidden items-center gap-2 rounded-full border px-3 py-1.5 text-xs md:flex"
      role="status"
      aria-live="polite"
    >
      {status === "checking" ? (
        <LoaderCircleIcon className="text-primary size-3.5 animate-spin" />
      ) : (
        <span
          className={cn(
            "size-2 rounded-full",
            status === "healthy" ? "bg-success" : "bg-destructive",
          )}
        />
      )}
      <span>{label}</span>
      {latency !== null ? (
        <span className="border-s ps-2 font-mono text-[11px]" dir="ltr">
          {numberFormat.format(latency)} {dictionary.health.unit}
        </span>
      ) : null}
      <button
        type="button"
        onClick={refresh}
        className="text-muted-foreground hover:text-foreground rounded-sm transition-colors"
        aria-label={dictionary.health.refresh}
        title={dictionary.health.refresh}
      >
        <RefreshCwIcon className="size-3.5" />
      </button>
    </div>
  )
}
