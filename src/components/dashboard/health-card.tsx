"use client"

import {
  ActivityIcon,
  CheckCircle2Icon,
  LoaderCircleIcon,
  RefreshCwIcon,
  TriangleAlertIcon,
} from "lucide-react"
import { useHealth } from "@/components/dashboard/health-provider"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { cn } from "@/lib/utils"
import type { Dictionary } from "@/i18n"
import type { Locale } from "@/i18n/config"

export function HealthCard({
  dictionary,
  locale,
}: {
  dictionary: Dictionary
  locale: Locale
}) {
  const { status, latency, checkedAt, refresh } = useHealth()
  const StatusIcon =
    status === "healthy"
      ? CheckCircle2Icon
      : status === "unavailable"
        ? TriangleAlertIcon
        : LoaderCircleIcon
  const label =
    status === "healthy"
      ? dictionary.health.healthy
      : status === "unavailable"
        ? dictionary.health.unavailable
        : dictionary.health.checking
  const numberFormat = new Intl.NumberFormat(
    locale === "fa" ? "fa-IR" : "en-US",
  )
  const dateFormat = new Intl.DateTimeFormat(
    locale === "fa" ? "fa-IR" : "en-US",
    {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    },
  )

  return (
    <Card className="h-full">
      <CardHeader>
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1.5">
            <CardTitle className="flex items-center gap-2">
              <ActivityIcon className="text-primary size-4" />
              {dictionary.dashboard.healthTitle}
            </CardTitle>
            <CardDescription>
              {dictionary.dashboard.healthDescription}
            </CardDescription>
          </div>
          <Badge
            variant="outline"
            className={cn(
              "gap-1.5",
              status === "healthy" && "text-success",
              status === "unavailable" && "text-destructive",
            )}
          >
            <StatusIcon
              className={cn(
                "size-3.5",
                status === "checking" && "animate-spin",
              )}
            />
            {label}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="mt-auto space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <div className="bg-muted/40 rounded-lg border p-3">
            <p className="text-muted-foreground text-xs">
              {dictionary.health.latency}
            </p>
            <p className="mt-1 font-mono text-sm" dir="ltr">
              {latency === null
                ? "—"
                : `${numberFormat.format(latency)} ${dictionary.health.unit}`}
            </p>
          </div>
          <div className="bg-muted/40 rounded-lg border p-3">
            <p className="text-muted-foreground text-xs">
              {dictionary.health.lastChecked}
            </p>
            <p className="mt-1 font-mono text-sm">
              {checkedAt ? dateFormat.format(new Date(checkedAt)) : "—"}
            </p>
          </div>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={refresh}
          className="w-full gap-2"
        >
          <RefreshCwIcon
            className={cn("size-3.5", status === "checking" && "animate-spin")}
          />
          {dictionary.health.refresh}
        </Button>
      </CardContent>
    </Card>
  )
}
