import { useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { api } from '@/lib/api'
import { Badge, Button, Card, Input, Skeleton, Switch } from '@/components/ui/primitives'
import { Check } from 'lucide-react'

type Setting = {
  key: string; category: string; type: string
  value: unknown; default: unknown; constraints: { min?: number; max?: number; options?: string[] } | null
  modified: boolean
}

const CATEGORY_LABEL_KEY: Record<string, string> = {
  resources: 'settings.resources',
  processing: 'settings.processing',
  chunking: 'settings.chunking',
  embedding: 'settings.embedding',
  rag: 'settings.rag',
}

export default function TechnicalSettings() {
  const { t } = useTranslation()
  const [settings, setSettings] = useState<Setting[] | null>(null)
  const [edits, setEdits] = useState<Record<string, unknown>>({})
  const [busy, setBusy] = useState(false)
  const [saved, setSaved] = useState(false)

  useEffect(() => {
    api.get<{ data: Setting[] }>('/api/v1/settings/technical')
      .then(r => setSettings(r.data))
      .catch(() => setSettings([]))
  }, [])

  const grouped = useMemo(() => {
    if (!settings) return {}
    const g: Record<string, Setting[]> = {}
    for (const s of settings) (g[s.category] ??= []).push(s)
    return g
  }, [settings])

  function change(key: string, type: string, raw: string | boolean) {
    const value = type === 'int' ? (typeof raw === 'boolean' ? raw : parseInt(String(raw) || '0', 10)) : raw
    setEdits(e => ({ ...e, [key]: value }))
  }

  async function save() {
    setBusy(true)
    try {
      const values = Object.entries(edits).map(([key, value]) => ({ key, value }))
      const res = await api.put<{ data: Setting[] }>('/api/v1/settings/technical', { values })
      setSettings(res.data)
      setEdits({})
      setSaved(true)
      setTimeout(() => setSaved(false), 2500)
    } finally { setBusy(false) }
  }

  if (!settings) return <div className="grid gap-4 md:grid-cols-2"><Skeleton className="h-64" /><Skeleton className="h-64" /></div>

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold">{t('settings.title')}</h1>
        <Button onClick={save} disabled={busy || Object.keys(edits).length === 0}>
          {saved && <Check size={15} aria-hidden />} {t('settings.save')}
        </Button>
      </div>

      {Object.entries(grouped).map(([category, items]) => (
        <Card key={category} className="space-y-4">
          <h2 className="font-semibold">{t(CATEGORY_LABEL_KEY[category] ?? category)}</h2>
          <div className="grid gap-3 md:grid-cols-2">
            {items.map(s => (
              <div key={s.key} className="flex items-center justify-between gap-3 rounded-lg bg-[var(--muted)] px-3 py-2.5">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium" dir="ltr">{s.key}</p>
                  <p className="text-xs text-[var(--muted-foreground)]">
                    {s.modified ? t('settings.modified') : t('settings.default')}
                    {s.constraints?.min !== undefined && s.constraints?.max !== undefined && ` · ${s.constraints.min}–${s.constraints.max}`}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  {s.modified && <Badge tone="warning">≠</Badge>}
                  {s.type === 'bool' ? (
                    <Switch checked={Boolean(edits[s.key] ?? s.value)} onChange={v => change(s.key, s.type, v)} label={s.key} />
                  ) : s.constraints?.options ? (
                    <select
                      className="h-9 rounded-lg border border-[var(--border)] bg-[var(--card)] px-2 text-sm cursor-pointer"
                      value={String(edits[s.key] ?? s.value)}
                      onChange={e => change(s.key, s.type, e.target.value)}
                    >
                      {s.constraints.options.map(o => <option key={o} value={o}>{o}</option>)}
                    </select>
                  ) : (
                    <Input
                      className="h-9 w-24 text-end" type="number" dir="ltr"
                      min={s.constraints?.min} max={s.constraints?.max}
                      value={String(edits[s.key] ?? s.value)}
                      onChange={e => change(s.key, s.type, e.target.value)}
                    />
                  )}
                </div>
              </div>
            ))}
          </div>
        </Card>
      ))}
    </div>
  )
}
