import { useEffect, useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { api } from '@/lib/api'
import { useAuth } from '@/stores/AuthContext'
import { Badge, Button, Card, Dialog, EmptyState, Field, Input, Skeleton, Textarea } from '@/components/ui/primitives'
import { FolderKanban, Pencil, Trash2, Plus, Search, Download } from 'lucide-react'

type Project = {
  id: number; name: string; slug: string; description: string | null
  is_active: boolean; documents_count?: number; created_at: string
}

export default function Projects() {
  const { t } = useTranslation()
  const { user } = useAuth()
  const isAdmin = user?.role === 'admin' || user?.role === 'super_admin'
  const [projects, setProjects] = useState<Project[] | null>(null)
  const [dialog, setDialog] = useState<{ mode: 'create' | 'edit'; project?: Project } | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<Project | null>(null)
  const [search, setSearch] = useState('')
  const [busy, setBusy] = useState(false)

  async function load(s = search) {
    setProjects(null)
    const res = await api.get<{ data: { data: Project[] } }>(`/api/v1/projects?search=${encodeURIComponent(s)}&per_page=100`)
    setProjects(res.data.data)
  }

  useEffect(() => { load() /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [])

  async function submit(e: FormEvent) {
    e.preventDefault()
    if (!dialog) return
    setBusy(true)
    const form = new FormData(e.target as HTMLFormElement)
    const payload = { name: form.get('name'), description: form.get('description') }
    try {
      if (dialog.mode === 'create') await api.post('/api/v1/projects', payload)
      else await api.put(`/api/v1/projects/${dialog.project!.id}`, payload)
      setDialog(null)
      await load()
    } finally { setBusy(false) }
  }

  async function doDelete() {
    if (!deleteTarget) return
    await api.del(`/api/v1/projects/${deleteTarget.id}`)
    setDeleteTarget(null)
    await load()
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-xl font-bold">{t('projects.title')}</h1>
        <div className="flex items-center gap-2">
          <div className="relative">
            <Search size={15} className="pointer-events-none absolute inset-y-0 start-3 my-auto text-[var(--muted-foreground)]" aria-hidden />
            <Input placeholder={t('projects.search')} className="ps-9 w-56" value={search}
              onChange={e => setSearch(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && load()} />
          </div>
          {isAdmin && (
            <Button onClick={() => setDialog({ mode: 'create' })}>
              <Plus size={16} aria-hidden /> {t('projects.new')}
            </Button>
          )}
        </div>
      </div>

      {projects === null ? (
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-32" />)}
        </div>
      ) : projects.length === 0 ? (
        <Card><EmptyState icon={<FolderKanban size={36} aria-hidden />} title={t('projects.empty')} /></Card>
      ) : (
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {projects.map(p => (
            <Card key={p.id} className="flex flex-col gap-2 transition-shadow hover:shadow-md">
              <div className="flex items-start justify-between gap-2">
                <Link to={`/projects/${p.id}`} className="font-semibold hover:text-[var(--color-primary)]">{p.name}</Link>
                <Badge tone={p.is_active ? 'success' : 'muted'}>{p.is_active ? t('projects.active') : t('projects.inactive')}</Badge>
              </div>
              <p className="line-clamp-2 min-h-10 text-sm text-[var(--muted-foreground)]">{p.description || '—'}</p>
              <div className="mt-auto flex items-center justify-between border-t border-[var(--border)] pt-3 text-xs text-[var(--muted-foreground)]">
                <span>{p.documents_count ?? 0} {t('projects.docsCount')}</span>
                {isAdmin && (
                  <span className="flex gap-1">
                    <Button variant="ghost" size="icon" aria-label={t('projects.export')} title={t('projects.export')}
                      onClick={async () => {
                        const res = await api.post<{ data: { download_url: string } }>(`/api/v1/projects/${p.id}/export`)
                        window.open(res.data.download_url, '_blank')
                      }}>
                      <Download size={14} aria-hidden />
                    </Button>
                    <Button variant="ghost" size="icon" onClick={() => setDialog({ mode: 'edit', project: p })} aria-label={t('projects.edit')}>
                      <Pencil size={14} aria-hidden />
                    </Button>
                    <Button variant="ghost" size="icon" onClick={() => setDeleteTarget(p)} aria-label={t('projects.delete')}>
                      <Trash2 size={14} className="text-[var(--destructive)]" aria-hidden />
                    </Button>
                  </span>
                )}
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Create / Edit dialog */}
      <Dialog open={!!dialog} onClose={() => setDialog(null)} title={dialog?.mode === 'create' ? t('projects.new') : t('projects.edit')}>
        <form onSubmit={submit} className="space-y-4">
          <Field label={t('projects.name')}>
            <Input name="name" required maxLength={120} defaultValue={dialog?.project?.name} />
          </Field>
          <Field label={t('projects.description')}>
            <Textarea name="description" maxLength={2000} defaultValue={dialog?.project?.description ?? ''} />
          </Field>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setDialog(null)}>{t('common.cancel')}</Button>
            <Button type="submit" disabled={busy}>{t('common.save')}</Button>
          </div>
        </form>
      </Dialog>

      {/* Delete confirm */}
      <Dialog open={!!deleteTarget} onClose={() => setDeleteTarget(null)} title={t('projects.delete')}>
        <p className="text-sm">
          {deleteTarget && t('projects.deleteConfirm', { name: deleteTarget.name })}
        </p>
        <div className="mt-4 flex justify-end gap-2">
          <Button variant="outline" onClick={() => setDeleteTarget(null)}>{t('common.cancel')}</Button>
          <Button variant="danger" onClick={doDelete}>{t('common.confirm')}</Button>
        </div>
      </Dialog>
    </div>
  )
}
