import { NetworkIcon, ShieldCheckIcon, WorkflowIcon } from "lucide-react"
import { HealthCard } from "@/components/dashboard/health-card"
import { KnowledgeGraph } from "@/components/dashboard/knowledge-graph"
import { Badge } from "@/components/ui/badge"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import type { Dictionary } from "@/i18n"
import type { Locale } from "@/i18n/config"

export function DashboardOverview({
  dictionary,
  locale,
}: {
  dictionary: Dictionary
  locale: Locale
}) {
  const numberFormat = new Intl.NumberFormat(
    locale === "fa" ? "fa-IR" : "en-US",
  )

  return (
    <div className="space-y-6">
      <section className="bg-card relative overflow-hidden rounded-2xl border">
        <div className="technical-grid pointer-events-none absolute inset-0 opacity-70" />
        <div className="relative grid items-center gap-6 p-6 sm:p-8 lg:grid-cols-[1.1fr_0.9fr] lg:gap-10">
          <div className="max-w-2xl">
            <Badge variant="outline" className="bg-background/80 mb-5 gap-2">
              <span className="bg-success size-1.5 rounded-full" />
              {dictionary.dashboard.heroBadge}
            </Badge>
            <p className="text-primary mb-3 text-sm font-medium">
              {dictionary.dashboard.eyebrow}
            </p>
            <h1 className="text-3xl leading-tight font-semibold tracking-tight sm:text-4xl lg:text-[2.75rem]">
              {dictionary.dashboard.title}
            </h1>
            <p className="text-muted-foreground mt-4 max-w-xl text-sm leading-7 sm:text-base">
              {dictionary.dashboard.description}
            </p>
            <div className="bg-background/80 text-muted-foreground mt-6 inline-flex items-center gap-2 rounded-lg border px-3 py-2 font-mono text-xs">
              <NetworkIcon className="text-secondary size-3.5" />
              <span dir="ltr">studio.webiro.ir</span>
            </div>
          </div>

          <div className="relative mx-auto w-full max-w-md lg:max-w-none">
            <KnowledgeGraph className="h-auto w-full" />
          </div>
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-3">
        <HealthCard dictionary={dictionary} locale={locale} />

        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <WorkflowIcon className="text-primary size-4" />
              {dictionary.dashboard.foundationTitle}
            </CardTitle>
            <CardDescription>
              {dictionary.dashboard.foundationDescription}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ol className="grid gap-3 md:grid-cols-3">
              {dictionary.dashboard.foundationItems.map((item, index) => (
                <li
                  key={item.title}
                  className="bg-muted/30 rounded-xl border p-4"
                >
                  <div className="mb-4 flex items-center justify-between gap-2">
                    <span className="text-primary font-mono text-xs" dir="ltr">
                      {numberFormat
                        .format(index + 1)
                        .padStart(2, locale === "fa" ? "۰" : "0")}
                    </span>
                    <Badge variant="outline" className="text-[10px]">
                      {item.status}
                    </Badge>
                  </div>
                  <h2 className="text-sm font-medium">{item.title}</h2>
                  <p className="text-muted-foreground mt-2 text-xs leading-6">
                    {item.description}
                  </p>
                </li>
              ))}
            </ol>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <ShieldCheckIcon className="text-secondary size-4" />
            {dictionary.dashboard.architectureTitle}
          </CardTitle>
          <CardDescription>
            {dictionary.dashboard.architectureDescription}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          <dl className="bg-border grid gap-px overflow-hidden rounded-xl border sm:grid-cols-2 lg:grid-cols-4">
            {dictionary.dashboard.facts.map((fact) => (
              <div key={fact.label} className="bg-card p-4">
                <dt className="text-muted-foreground text-xs">{fact.label}</dt>
                <dd className="mt-2 font-mono text-xs leading-5" dir="ltr">
                  {fact.value}
                </dd>
              </div>
            ))}
          </dl>
          <div className="border-primary/20 bg-primary/5 flex flex-col gap-2 rounded-xl border p-4 sm:flex-row sm:items-start">
            <ShieldCheckIcon className="text-primary mt-0.5 size-4 shrink-0" />
            <div>
              <p className="text-sm font-medium">
                {dictionary.dashboard.noteTitle}
              </p>
              <p className="text-muted-foreground mt-1 text-xs leading-6">
                {dictionary.dashboard.noteDescription}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
