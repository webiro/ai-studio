import { useEffect, useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { api } from '@/lib/api'
import { Badge, Button, Card, Dialog, EmptyState, Field, Input, Skeleton, Textarea } from '@/components/ui/primitives'
import { FlaskConical, Plus, Play } from 'lucide-react'

type Dataset = { id: number; name: string; language: string; items_count?: number }
type Run = { id: number; dataset_id: number; embedding_model: string | null; top_k: number; recall_at_k: number | null; precision_at_k: number | null; mrr: number | null; hit_rate: number | null; avg_latency_ms: number | null; created_at: string }

type ProjectLite = { id: number; name: string }

export default function Evaluation() {
  const { t } = useTranslation()
  const [projects, setProjects] = useState<ProjectLite[]>([])
  const [projectId, setProjectId] = useState('')
  const [datasets, setDatasets] = useState<Dataset[] | null>(null)
  const [runs, setRuns] = useState<Run[] | null>(null)
  const [creating, setCreating] = useState(false)
  const [running, setRunning] = useState<number | null>(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    api.get<{ data: { data: ProjectLite[] } }>('/api/v1/projects?per_page=100').then(r => {
      setProjects(r.data.data)
      if (r.data.data.length) setProjectId(String(r.data.data[0].id))
    }).catch(() => setProjects([]))
  }, [])

  const load = () => {
    if (!projectId) { setDatasets([]); setRuns([]); return }
    setDatasets(null); setRuns(null)
    api.get<{ data: Dataset[] }>(`/api/v1/projects/${projectId}/evaluation/datasets`).then(r => setDatasets(r.data)).catch(() => setDatasets([]))
    api.get<{ data: Run[] }>(`/api/v1/projects/${projectId}/evaluation/runs`).then(r => setRuns(r.data)).catch(() => setRuns([]))
  }

  useEffect(load, [projectId]) // eslint-disable-line react-hooks/exhaustive-deps

  async function createDataset(e: FormEvent) {
    e.preventDefault()
    if (!projectId) return
    setBusy(true)
    const form = new FormData(e.target as HTMLFormElement)
    const items = String(form.get('questions') || '').split('\n').map(q => q.trim()).filter(Boolean)
      .map(q => ({ question: q }))
    try {
      await api.post(`/api/v1/projects/${projectId}/evaluation/datasets`, {
        name: form.get('name'), language: 'fa', items,
      })
      setCreating(false)
      load()
    } finally { setBusy(false) }
  }

  async function runEval(ds: Dataset) {
    setRunning(ds.id)
    try {
      await api.post(`/api/v1/projects/${projectId}/evaluation/datasets/${ds.id}/run`, { top_k: 5 })
      load()
    } catch (err: any) {
      alert(err?.message ?? 'error')
    } finally { setRunning(null) }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-xl font-bold">{t('evaluation.title')}</h1>
        <select className="h-10 w-56 rounded-lg border border-[var(--border)] bg-[var(--card)] px-3 text-sm cursor-pointer"
          value={projectId} onChange={e => setProjectId(e.target.value)} aria-label="project">
          <option value="" disabled>{t('evaluation.selectProject')}</option>
          {projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
        {projectId && <Button onClick={() => setCreating(true)}><Plus size={16} aria-hidden /> {t('evaluation.newDataset')}</Button>}
      </div>

      {!projectId ? <Card><EmptyState icon={<FlaskConical size={36} aria-hidden />} title={t('evaluation.selectProject')} /></Card> : (
        <div className="grid gap-4 lg:grid-cols-2">
          <Card className="space-y-3">
            <h2 className="font-semibold">{t('evaluation.items')}</h2>
            {datasets === null ? <Skeleton className="h-32" /> : datasets.length === 0 ? (
              <EmptyState title={t('evaluation.empty')} />
            ) : datasets.map(ds => (
              <div key={ds.id} className="flex items-center justify-between rounded-lg bg-[var(--muted)] px-3 py-2">
                <div>
                  <p className="text-sm font-medium">{ds.name}</p>
                  <p className="text-xs text-[var(--muted-foreground)]">{ds.items_count ?? 0} items · {ds.language}</p>
                </div>
                <Button size="sm" variant="outline" onClick={() => runEval(ds)} disabled={running !== null}>
                  {running === ds.id ? t('evaluation.running') : (<><Play size={13} aria-hidden /> {t('evaluation.run')}</>)}
                </Button>
              </div>
            ))}
          </Card>

          <Card className="space-y-3">
            <h2 className="font-semibold">{t('evaluation.runs')}</h2>
            {runs === null ? <Skeleton className="h-32" /> : runs.length === 0 ? (
              <EmptyState title={t('evaluation.noRuns')} />
            ) : runs.map(r => (
              <div key={r.id} className="rounded-lg bg-[var(--muted)] p-3">
                <div className="flex items-center justify-between text-sm">
                  <span className="font-medium" dir="ltr">{r.embedding_model ?? '—'}</span>
                  <Badge tone="primary">top-{r.top_k}</Badge>
                </div>
                <div className="mt-2 grid grid-cols-4 gap-2 text-center text-xs" dir="ltr">
                  <Metric label={t('evaluation.recall')} value={r.recall_at_k} />
                  <Metric label={t('evaluation.precision')} value={r.precision_at_k} />
                  <Metric label={t('evaluation.mrr')} value={r.mrr} />
                  <Metric label={t('evaluation.hit')} value={r.hit_rate} />
                </div>
              </div>
            ))}
          </Card>
        </div>
      )}

      <Dialog open={creating} onClose={() => setCreating(false)} title={t('evaluation.newDataset')}>
        <form onSubmit={createDataset} className="space-y-4">
          <Field label={t('evaluation.datasetName')}>
            <Input name="name" required maxLength={120} />
          </Field>
          <Field label={t('evaluation.question')}>
            <Textarea name="questions" required className="min-h-40" placeholder={'سؤال اول\nسؤال دوم\nسؤال سوم'} />
          </Field>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setCreating(false)}>{t('common.cancel')}</Button>
            <Button type="submit" disabled={busy}>{t('common.save')}</Button>
          </div>
        </form>
      </Dialog>
    </div>
  )
}

function Metric({ label, value }: { label: string; value: number | null }) {
  return (
    <div className="rounded-lg bg-[var(--card)] p-2">
      <p className="font-semibold" dir="ltr">{value !== null ? value.toFixed(3) : '—'}</p>
      <p className="text-[10px] text-[var(--muted-foreground)]">{label}</p>
    </div>
  )
}
