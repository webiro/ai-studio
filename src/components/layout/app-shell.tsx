"use client"

import { useLayoutEffect, useState, type ReactNode } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import {
  BotIcon,
  DatabaseIcon,
  FlaskConicalIcon,
  FolderKanbanIcon,
  Globe2Icon,
  LayoutDashboardIcon,
  MenuIcon,
  Settings2Icon,
} from "lucide-react"
import { BrandMark } from "@/components/brand-mark"
import { HealthProvider } from "@/components/dashboard/health-provider"
import { AuthShell } from "@/components/layout/auth-shell"
import { HealthIndicator } from "@/components/layout/health-indicator"
import { LocaleSwitcher } from "@/components/layout/locale-switcher"
import { ThemeToggle } from "@/components/layout/theme-toggle"
import { Badge } from "@/components/ui/badge"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet"
import type { Dictionary } from "@/i18n"
import type { Locale } from "@/i18n/config"
import { cn } from "@/lib/utils"

const navigation = [
  { key: "overview", href: "", icon: LayoutDashboardIcon, available: true },
  {
    key: "workspace",
    href: "/workspace",
    icon: FolderKanbanIcon,
    available: true,
  },
  {
    key: "projects",
    href: "/projects",
    icon: FolderKanbanIcon,
    available: false,
  },
  {
    key: "knowledge",
    href: "/knowledge",
    icon: DatabaseIcon,
    available: true,
  },
  { key: "assistants", href: "/assistants", icon: BotIcon, available: false },
  {
    key: "evaluation",
    href: "/evaluation",
    icon: FlaskConicalIcon,
    available: false,
  },
  { key: "settings", href: "/settings", icon: Settings2Icon, available: false },
] as const

type ShellProps = {
  children: ReactNode
  locale: Locale
  dictionary: Dictionary
}

export function AppShell({ children, locale, dictionary }: ShellProps) {
  const pathname = usePathname()
  const isAuthRoute =
    /\/(sign-in|sign-up|forgot-password|reset-password)$/.test(pathname)

  if (isAuthRoute) {
    return (
      <AuthShell locale={locale} dictionary={dictionary}>
        {children}
      </AuthShell>
    )
  }

  return (
    <HealthProvider>
      <ShellFrame locale={locale} dictionary={dictionary}>
        {children}
      </ShellFrame>
    </HealthProvider>
  )
}

function ShellFrame({ children, locale, dictionary }: ShellProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const pathname = usePathname()
  const overviewHref = `/${locale}`

  useLayoutEffect(() => {
    document.documentElement.lang = locale
    document.documentElement.dir = locale === "fa" ? "rtl" : "ltr"
  }, [locale])

  const sidebar = (
    <SidebarContent
      dictionary={dictionary}
      pathname={pathname}
      overviewHref={overviewHref}
      onNavigate={() => setMobileMenuOpen(false)}
    />
  )

  const isWorkspaceRoute = pathname.startsWith(`${overviewHref}/workspace`)
  const isKnowledgeRoute = pathname.startsWith(`${overviewHref}/knowledge`)

  return (
    <div className="bg-background min-h-svh">
      <a
        href="#main-content"
        className="bg-primary text-primary-foreground fixed start-4 top-4 z-[100] -translate-y-24 rounded-lg px-4 py-2 text-sm font-medium transition-transform focus:translate-y-0"
      >
        {dictionary.common.skipToContent}
      </a>

      <aside className="bg-sidebar text-sidebar-foreground fixed inset-y-0 start-0 z-30 hidden w-64 border-e lg:block">
        {sidebar}
      </aside>

      <div className="lg:ps-64">
        <header className="bg-background/90 supports-[backdrop-filter]:bg-background/75 sticky top-0 z-20 border-b backdrop-blur">
          <div className="flex h-16 items-center gap-3 px-4 sm:px-6">
            <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
              <SheetContent
                side={locale === "fa" ? "right" : "left"}
                className="bg-sidebar text-sidebar-foreground w-72 border-e p-0"
                closeLabel={dictionary.common.closeMenu}
              >
                <SheetHeader className="sr-only">
                  <SheetTitle>{dictionary.nav.primary}</SheetTitle>
                  <SheetDescription>
                    {dictionary.brand.workspace}
                  </SheetDescription>
                </SheetHeader>
                {sidebar}
              </SheetContent>
            </Sheet>

            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="text-muted-foreground hover:bg-muted hover:text-foreground inline-flex size-9 items-center justify-center rounded-lg border transition-colors lg:hidden"
              aria-label={dictionary.common.openMenu}
            >
              <MenuIcon className="size-4" />
            </button>

            <div className="min-w-0">
              <p className="truncate text-sm font-medium">
                {isWorkspaceRoute
                  ? dictionary.nav.workspace
                  : isKnowledgeRoute
                    ? dictionary.nav.knowledge
                    : dictionary.nav.overview}
              </p>
              <p className="text-muted-foreground hidden truncate text-xs sm:block">
                {dictionary.brand.workspace}
              </p>
            </div>

            <div className="ms-auto flex items-center gap-1.5">
              <HealthIndicator dictionary={dictionary} locale={locale} />
              <LocaleSwitcher locale={locale} dictionary={dictionary} />
              <ThemeToggle dictionary={dictionary} />
            </div>
          </div>
        </header>

        <main
          id="main-content"
          tabIndex={-1}
          className="mx-auto w-full max-w-[1500px] px-4 py-6 outline-none sm:px-6 sm:py-8 lg:px-8"
        >
          {children}
        </main>
      </div>
    </div>
  )
}

function SidebarContent({
  dictionary,
  pathname,
  overviewHref,
  onNavigate,
}: {
  dictionary: Dictionary
  pathname: string
  overviewHref: string
  onNavigate: () => void
}) {
  const isOverview =
    pathname === overviewHref || pathname === `${overviewHref}/`

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex h-16 items-center gap-3 border-b px-5">
        <BrandMark className="text-primary size-9 shrink-0" />
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold">
            {dictionary.brand.name}
          </p>
          <p className="text-muted-foreground truncate text-xs">
            {dictionary.brand.product}
          </p>
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto px-3 py-5">
        <div className="mb-3 flex items-center justify-between px-2">
          <p className="text-muted-foreground text-xs font-medium">
            {dictionary.nav.primary}
          </p>
          <Badge variant="outline" className="text-[10px]">
            {dictionary.common.current}
          </Badge>
        </div>

        <nav aria-label={dictionary.nav.primary} className="space-y-1">
          {navigation.map((item) => {
            const Icon = item.icon
            const label = dictionary.nav[item.key]
            const href = `${overviewHref}${item.href}`
            const isActive = item.href
              ? pathname === href || pathname.startsWith(`${href}/`)
              : isOverview

            if (!item.available) {
              return (
                <div
                  key={item.key}
                  aria-disabled="true"
                  className="text-muted-foreground/70 flex items-center gap-3 rounded-lg px-3 py-2 text-sm"
                >
                  <Icon className="size-4 shrink-0" />
                  <span className="truncate">{label}</span>
                  <span className="text-muted-foreground/60 ms-auto text-[10px]">
                    {dictionary.common.soon}
                  </span>
                </div>
              )
            }

            return (
              <Link
                key={item.key}
                href={href}
                onClick={onNavigate}
                aria-current={isActive ? "page" : undefined}
                className={cn(
                  "flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors",
                  isActive
                    ? "bg-sidebar-accent text-sidebar-accent-foreground font-medium"
                    : "text-muted-foreground hover:bg-sidebar-accent/60 hover:text-sidebar-accent-foreground",
                )}
              >
                <Icon className="size-4 shrink-0" />
                <span className="truncate">{label}</span>
              </Link>
            )
          })}
        </nav>

        <div className="bg-sidebar-accent/40 mt-6 rounded-lg border p-3">
          <p className="text-sidebar-accent-foreground text-xs font-medium">
            {dictionary.nav.upcoming}
          </p>
          <p className="text-muted-foreground mt-1 text-[11px] leading-5">
            {dictionary.dashboard.noteDescription}
          </p>
        </div>
      </div>

      <div className="border-t p-3">
        <div className="bg-background/60 flex items-center gap-2 rounded-lg border px-3 py-2.5">
          <Globe2Icon className="text-secondary size-4 shrink-0" />
          <div className="min-w-0">
            <p className="text-muted-foreground text-[10px]">
              {dictionary.common.domain}
            </p>
            <p className="truncate font-mono text-[11px]" dir="ltr">
              studio.webiro.ir
            </p>
          </div>
        </div>
        <p className="text-muted-foreground mt-2 px-1 text-[10px]">
          {dictionary.dashboard.heroBadge}
        </p>
      </div>
    </div>
  )
}
