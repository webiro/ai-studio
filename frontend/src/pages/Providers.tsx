import { useEffect, useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { api } from '@/lib/api'
import { Badge, Button, Card, Dialog, EmptyState, Field, Input, Select, Skeleton, Spinner } from '@/components/ui/primitives'
import { Bot, Pencil, Trash2, Plus, Zap } from 'lucide-react'

type Provider = {
  id: number; name: string; driver: string; base_url: string
  api_key_masked: string | null; has_api_key: boolean
  default_model: string | null; embedding_model: string | null
  enabled: boolean; is_default: boolean
  last_test_status: string | null; last_tested_at: string | null
}

export default function Providers() {
  const { t } = useTranslation()
  const [providers, setProviders] = useState<Provider[] | null>(null)
  const [editing, setEditing] = useState<Provider | 'new' | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<Provider | null>(null)
  const [testing, setTesting] = useState<number | null>(null)
  const [testResult, setTestResult] = useState<{ ok: boolean; error: string | null } | null>(null)
  const [busy, setBusy] = useState(false)

  async function load() {
    setProviders(null)
    const res = await api.get<{ data: Provider[] }>('/api/v1/providers')
    setProviders(res.data)
  }

  useEffect(() => { load() }, [])

  async function submit(e: FormEvent) {
    e.preventDefault()
    if (!editing) return
    setBusy(true)
    const form = new FormData(e.target as HTMLFormElement)
    const payload: Record<string, unknown> = {
      name: form.get('name'), driver: form.get('driver'),
      base_url: form.get('base_url'),
      default_model: form.get('default_model') || null,
      embedding_model: form.get('embedding_model') || null,
      enabled: form.get('enabled') === 'on',
      is_default: form.get('is_default') === 'on',
    }
    const key = form.get('api_key')
    if (key) payload.api_key = key
    try {
      if (editing === 'new') await api.post('/api/v1/providers', { ...payload, api_key: key })
      else await api.put(`/api/v1/providers/${(editing as Provider).id}`, payload)
      setEditing(null)
      await load()
    } finally { setBusy(false) }
  }

  async function test(p: Provider) {
    setTesting(p.id)
    setTestResult(null)
    try {
      const res = await api.post<{ data: { ok: boolean; error: string | null } }>(`/api/v1/providers/${p.id}/test`)
      setTestResult(res.data)
      await load()
    } finally { setTesting(null) }
  }

  if (!providers) return <div className="grid gap-3 md:grid-cols-2">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-36" />)}</div>

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold">{t('providers.title')}</h1>
        <Button onClick={() => setEditing('new')}><Plus size={16} aria-hidden /> {t('providers.new')}</Button>
      </div>

      {providers.length === 0 ? (
        <Card><EmptyState icon={<Bot size={36} aria-hidden />} title={t('providers.empty')} /></Card>
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          {providers.map(p => (
            <Card key={p.id} className="space-y-3">
              <div className="flex items-start justify-between">
                <div>
                  <p className="font-semibold">{p.name}</p>
                  <p className="text-xs text-[var(--muted-foreground)]" dir="ltr">{p.driver} · {p.base_url}</p>
                </div>
                <div className="flex gap-1">
                  {p.is_default && <Badge tone="primary">{t('providers.isDefault')}</Badge>}
                  <Badge tone={p.enabled ? 'success' : 'muted'}>{p.enabled ? t('providers.enabled') : '—'}</Badge>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs text-[var(--muted-foreground)]">
                <span dir="ltr">LLM: {p.default_model || '—'}</span>
                <span dir="ltr">Embed: {p.embedding_model || '—'}</span>
                <span dir="ltr">Key: {p.api_key_masked || '—'}</span>
                <span>{t('providers.lastTest')}: {p.last_test_status ?? '—'}</span>
              </div>
              <div className="flex items-center justify-between border-t border-[var(--border)] pt-3">
                {testResult && testing === null && (
                  <Badge tone={testResult.ok ? 'success' : 'danger'}>
                    {testResult.ok ? t('providers.testOk') : t('providers.testFailed')}
                  </Badge>
                )}
                {p.last_test_status === 'error' && testing !== p.id && <Badge tone="danger">{t('providers.testFailed')}</Badge>}
                <span className="flex gap-1 ms-auto">
                  <Button variant="outline" size="sm" onClick={() => test(p)} disabled={testing !== null}>
                    {testing === p.id ? (<><Spinner className="h-3.5 w-3.5" /> {t('providers.testing')}</>) : (<><Zap size={14} aria-hidden /> {t('providers.test')}</>)}
                  </Button>
                  <Button variant="ghost" size="icon" onClick={() => setEditing(p)} aria-label="edit"><Pencil size={14} aria-hidden /></Button>
                  <Button variant="ghost" size="icon" onClick={() => setDeleteTarget(p)} aria-label="delete"><Trash2 size={14} className="text-[var(--destructive)]" aria-hidden /></Button>
                </span>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Dialog open={!!editing} onClose={() => setEditing(null)} title={editing === 'new' ? t('providers.new') : t('providers.title')}>
        <form onSubmit={submit} className="space-y-4">
          <Field label={t('providers.name')}><Input name="name" required maxLength={120} defaultValue={editing !== 'new' && editing !== null ? editing.name : ''} /></Field>
          <Field label={t('providers.driver')}>
            <Select name="driver" defaultValue={editing !== 'new' && editing !== null ? editing.driver : 'openai_compatible'}>
              <option value="openai_compatible">OpenAI-compatible</option>
              <option value="pasta_cloud">PastaCloud</option>
              <option value="anthropic">Anthropic-compatible</option>
              <option value="gemini">Google Gemini</option>
            </Select>
          </Field>
          <Field label={t('providers.baseUrl')}><Input name="base_url" type="url" dir="ltr" required defaultValue={editing !== 'new' && editing !== null ? editing.base_url : ''} /></Field>
          <Field label={t('providers.apiKey')} error={editing !== 'new' ? t('providers.apiKeyHint') : undefined}>
            <Input name="api_key" type="password" dir="ltr" autoComplete="off" />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label={t('providers.defaultModel')}><Input name="default_model" dir="ltr" defaultValue={editing !== 'new' && editing !== null ? editing.default_model ?? '' : ''} /></Field>
            <Field label={t('providers.embeddingModel')}><Input name="embedding_model" dir="ltr" defaultValue={editing !== 'new' && editing !== null ? editing.embedding_model ?? '' : ''} /></Field>
          </div>
          <div className="flex items-center gap-6">
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="enabled" defaultChecked={editing !== 'new' && editing !== null ? editing.enabled : true} /> {t('providers.enabled')}</label>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="is_default" defaultChecked={editing !== 'new' && editing !== null ? editing.is_default : false} /> {t('providers.isDefault')}</label>
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setEditing(null)}>{t('common.cancel')}</Button>
            <Button type="submit" disabled={busy}>{t('common.save')}</Button>
          </div>
        </form>
      </Dialog>

      <Dialog open={!!deleteTarget} onClose={() => setDeleteTarget(null)} title="Delete">
        <p className="text-sm">{deleteTarget?.name} — {t('common.confirm')}?</p>
        <div className="mt-4 flex justify-end gap-2">
          <Button variant="outline" onClick={() => setDeleteTarget(null)}>{t('common.cancel')}</Button>
          <Button variant="danger" onClick={async () => { await api.del(`/api/v1/providers/${deleteTarget!.id}`); setDeleteTarget(null); await load() }}>
            {t('common.confirm')}
          </Button>
        </div>
      </Dialog>
    </div>
  )
}
