import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { api } from '@/lib/api'
import { Badge, Card, EmptyState, Skeleton } from '@/components/ui/primitives'
import { Database, HardDrive, Bot, Cpu } from 'lucide-react'
import type { ReactNode } from 'react'

type Stats = {
  projects: { total: number; active: number }
  documents: { total: number; indexed: number; pending: number; failed: number }
  chunks: number
  queue: { pending_jobs: number | null; failed_jobs: number; workers: number; paused: boolean; safe_mode: boolean }
  services: Record<string, boolean>
  ram: { limit_mb: number; used_mb: number } | null
  recent_activity: { action: string; status: string; at: string }[]
  recent_errors: { id: number; uuid: string; failed_at: string }[]
}

export default function Dashboard() {
  const { t, i18n } = useTranslation()
  const [stats, setStats] = useState<Stats | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api.get<{ data: Stats }>('/api/v1/dashboard')
      .then(r => setStats(r.data))
      .catch(() => setStats(null))
      .finally(() => setLoading(false))
  }, [])

  if (loading) {
    return (
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 8 }).map((_, i) => <Skeleton key={i} className="h-28" />)}
      </div>
    )
  }

  if (!stats) return <EmptyState title={t('dashboard.noData')} />

  const serviceIcon: Record<string, ReactNode> = {
    mysql: <Database size={16} aria-hidden />, redis: <HardDrive size={16} aria-hidden />,
    qdrant: <Bot size={16} aria-hidden />, processing: <Cpu size={16} aria-hidden />,
  }

  return (
    <div className="space-y-6">
      <h1 className="text-xl font-bold">{t('dashboard.title')}</h1>

      {/* KPI cards */}
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <Kpi label={t('dashboard.projects')} value={stats.projects.total} sub={`${stats.projects.active} ${t('dashboard.projects')}`} />
        <Kpi label={t('dashboard.documents')} value={stats.documents.total} sub={`${stats.documents.indexed} ${t('dashboard.indexed')}`} />
        <Kpi label={t('dashboard.pending')} value={stats.documents.pending} sub={`${stats.documents.failed} ${t('dashboard.failed')}`} />
        <Kpi label={t('dashboard.chunks')} value={stats.chunks} />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        {/* Services */}
        <Card>
          <h2 className="mb-3 font-semibold">{t('dashboard.services')}</h2>
          <div className="grid grid-cols-2 gap-2">
            {Object.entries(stats.services).map(([name, up]) => (
              <div key={name} className="flex items-center justify-between rounded-lg bg-[var(--muted)] px-3 py-2 text-sm">
                <span className="flex items-center gap-2">{serviceIcon[name] ?? name}</span>
                <Badge tone={up ? 'success' : 'danger'}>{up ? t('dashboard.on') : t('dashboard.off')}</Badge>
              </div>
            ))}
          </div>
        </Card>

        {/* Queue */}
        <Card>
          <h2 className="mb-3 font-semibold">{t('dashboard.queue')}</h2>
          <div className="grid grid-cols-2 gap-2 text-sm">
            <Row label={t('dashboard.workers')} value={stats.queue.workers} />
            <Row label={t('dashboard.pending')} value={stats.queue.pending_jobs ?? t('dashboard.unknown')} />
            <Row label="failed jobs" value={stats.queue.failed_jobs} />
            <div className="flex items-center justify-between rounded-lg bg-[var(--muted)] px-3 py-2">
              <span>{t('dashboard.safeMode')}</span>
              <Badge tone={stats.queue.safe_mode ? 'success' : 'warning'}>{stats.queue.safe_mode ? t('dashboard.on') : t('dashboard.off')}</Badge>
            </div>
          </div>
        </Card>

        {/* RAM */}
        <Card>
          <h2 className="mb-3 font-semibold">{t('dashboard.ram')}</h2>
          {stats.ram ? (
            <>
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-[var(--muted)]">
                <div className="h-full rounded-full bg-[var(--color-primary)] transition-all"
                  style={{ width: `${Math.min(100, Math.round((stats.ram.used_mb / stats.ram.limit_mb) * 100))}%` }} />
              </div>
              <p className="mt-2 text-sm text-[var(--muted-foreground)]">
                {stats.ram.used_mb} / {stats.ram.limit_mb} MB
              </p>
            </>
          ) : <p className="text-sm text-[var(--muted-foreground)]">{t('dashboard.unknown')}</p>}
        </Card>

        {/* Activity */}
        <Card>
          <h2 className="mb-3 font-semibold">{t('dashboard.recentActivity')}</h2>
          {stats.recent_activity.length === 0 ? <p className="text-sm text-[var(--muted-foreground)]">{t('dashboard.noData')}</p> : (
            <ul className="space-y-1.5 text-sm">
              {stats.recent_activity.map((a, i) => (
                <li key={i} className="flex items-center justify-between">
                  <span dir="ltr" className="font-mono text-xs">{a.action}</span>
                  <span className="text-xs text-[var(--muted-foreground)]">{new Date(a.at).toLocaleString(i18n.language === 'fa' ? 'fa-IR' : 'en-US')}</span>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </div>
  )
}

function Kpi({ label, value, sub }: { label: string; value: number; sub?: string }) {
  return (
    <Card className="flex flex-col gap-1">
      <span className="text-sm text-[var(--muted-foreground)]">{label}</span>
      <span className="text-3xl font-bold" dir="ltr">{value.toLocaleString()}</span>
      {sub && <span className="text-xs text-[var(--muted-foreground)]">{sub}</span>}
    </Card>
  )
}

function Row({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="flex items-center justify-between rounded-lg bg-[var(--muted)] px-3 py-2">
      <span>{label}</span>
      <span className="font-semibold" dir="auto">{value}</span>
    </div>
  )
}
