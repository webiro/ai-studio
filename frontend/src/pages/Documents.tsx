import { useCallback, useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useParams } from 'react-router-dom'
import { api } from '@/lib/api'
import { useAuth } from '@/stores/AuthContext'
import { Badge, Button, Card, Dialog, EmptyState, Select, Skeleton, Spinner } from '@/components/ui/primitives'
import { FileText, Upload, Trash2, RefreshCw, Download, ChevronRight } from 'lucide-react'

type Doc = {
  id: number; project_id: number; original_name: string; file_ext: string; file_size: number
  status: string; page_count: number | null; chunk_count: number | null; version: number
  error: { message?: string } | null; pipeline: Record<string, { status: string; duration_ms?: number; error?: string }> | null
  created_at: string; chunks_count?: number
}

type ProjectLite = { id: number; name: string }

export default function Documents() {
  const { t } = useTranslation()
  const { id: routeProjectId } = useParams()
  const { user } = useAuth()
  const isAdmin = user?.role === 'admin' || user?.role === 'super_admin'

  const [projects, setProjects] = useState<ProjectLite[]>([])
  const [projectId, setProjectId] = useState<string>(routeProjectId ?? '')
  const [docs, setDocs] = useState<Doc[] | null>(null)
  const [uploading, setUploading] = useState(false)
  const [uploadMsg, setUploadMsg] = useState<{ tone: 'ok' | 'err'; text: string } | null>(null)
  const [chunksDoc, setChunksDoc] = useState<Doc | null>(null)
  const [chunks, setChunks] = useState<{ data: { id: number; chunk_index: number; text: string; embedded: boolean }[] } | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    api.get<{ data: { data: ProjectLite[] } }>('/api/v1/projects?per_page=100').then(r => {
      setProjects(r.data.data)
      if (!projectId && r.data.data.length) setProjectId(String(r.data.data[0].id))
    }).catch(() => setProjects([]))
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const load = useCallback(() => {
    if (!projectId) { setDocs([]); return }
    setDocs(null)
    api.get<{ data: { data: Doc[] } }>(`/api/v1/projects/${projectId}/documents?per_page=100`)
      .then(r => setDocs(r.data.data)).catch(() => setDocs([]))
  }, [projectId])

  useEffect(() => { load() }, [load])

  async function upload() {
    const file = fileRef.current?.files?.[0]
    if (!file || !projectId) return
    setUploading(true)
    setUploadMsg(null)
    const form = new FormData()
    form.append('file', file)
    try {
      await api.upload(`/api/v1/projects/${projectId}/documents`, form)
      setUploadMsg({ tone: 'ok', text: file.name })
      if (fileRef.current) fileRef.current.value = ''
      load()
    } catch (err: any) {
      if (err?.status === 409) setUploadMsg({ tone: 'err', text: 'duplicate' })
      else setUploadMsg({ tone: 'err', text: err?.message ?? 'error' })
    } finally { setUploading(false) }
  }

  async function openChunks(doc: Doc) {
    setChunksDoc(doc)
    const res = await api.get<{ data: { data: any[] } }>(`/api/v1/projects/${projectId}/documents/${doc.id}/chunks?per_page=100`)
    setChunks(res.data)
  }

  const statusTone = (s: string) => s === 'indexed' ? 'success' : s === 'failed' ? 'danger' : s === 'processing' ? 'warning' : 'muted'

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-xl font-bold">{t('nav.documents')}</h1>
        <Select className="w-56" value={projectId} onChange={e => setProjectId(e.target.value)} aria-label="project">
          <option value="" disabled>{t('chat.selectProject')}</option>
          {projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
        </Select>
        {isAdmin && projectId && (
          <span className="flex items-center gap-2">
            <input ref={fileRef} type="file" className="text-sm" aria-label="file" />
            <Button onClick={upload} disabled={uploading}>
              {uploading ? <Spinner className="h-4 w-4" /> : <Upload size={15} aria-hidden />} {t('nav.documents')}
            </Button>
          </span>
        )}
        {uploadMsg && (
          <Badge tone={uploadMsg.tone === 'ok' ? 'success' : 'danger'}>
            {uploadMsg.tone === 'ok' ? '✓ ' : '✕ '}{uploadMsg.text}
          </Badge>
        )}
      </div>

      {!projectId ? (
        <Card><EmptyState icon={<FileText size={36} aria-hidden />} title={t('chat.empty')} /></Card>
      ) : docs === null ? (
        <div className="space-y-2">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-16" />)}</div>
      ) : docs.length === 0 ? (
        <Card><EmptyState icon={<FileText size={36} aria-hidden />} title={t('projects.empty')} /></Card>
      ) : (
        <div className="space-y-2">
          {docs.map(d => (
            <Card key={d.id} className="flex flex-wrap items-center gap-3 py-3">
              <FileText size={18} className="text-[var(--muted-foreground)]" aria-hidden />
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium">{d.original_name}</p>
                <p className="text-xs text-[var(--muted-foreground)]" dir="ltr">
                  {d.file_ext.toUpperCase()} · {(d.file_size / 1024).toFixed(1)} KB · v{d.version}
                  {d.page_count ? ` · ${d.page_count}p` : ''} {d.chunk_count ? ` · ${d.chunk_count} chunks` : ''}
                </p>
                {d.status === 'failed' && d.error?.message && (
                  <p className="text-xs text-[var(--destructive)]" dir="auto">{d.error.message}</p>
                )}
              </div>
              <Badge tone={statusTone(d.status)}>{d.status}</Badge>
              <span className="flex gap-1">
                <Button variant="ghost" size="icon" onClick={() => openChunks(d)} aria-label="chunks" title="chunks">
                  <ChevronRight size={15} className="rtl:rotate-180" aria-hidden />
                </Button>
                <a href={`/api/v1/projects/${projectId}/documents/${d.id}/download`} target="_blank" rel="noreferrer"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-lg hover:bg-[var(--muted)]" aria-label="download">
                  <Download size={15} aria-hidden />
                </a>
                {isAdmin && (
                  <>
                    <Button variant="ghost" size="icon" aria-label="reprocess"
                      onClick={async () => { await api.post(`/api/v1/projects/${projectId}/documents/${d.id}/reprocess`); load() }}>
                      <RefreshCw size={15} aria-hidden />
                    </Button>
                    <Button variant="ghost" size="icon" aria-label="delete"
                      onClick={async () => { await api.del(`/api/v1/projects/${projectId}/documents/${d.id}`); load() }}>
                      <Trash2 size={15} className="text-[var(--destructive)]" aria-hidden />
                    </Button>
                  </>
                )}
              </span>
            </Card>
          ))}
        </div>
      )}

      <Dialog open={!!chunksDoc} onClose={() => setChunksDoc(null)} title={`${chunksDoc?.original_name ?? ''} — chunks`}>
        {chunks === null ? <Skeleton className="h-40" /> : chunks.data.length === 0 ? (
          <p className="text-sm text-[var(--muted-foreground)]">{t('dashboard.noData')}</p>
        ) : (
          <div className="space-y-2 max-h-[55vh] overflow-y-auto">
            {chunks.data.map(c => (
              <div key={c.id} className="rounded-lg bg-[var(--muted)] p-3">
                <div className="mb-1 flex items-center justify-between text-xs text-[var(--muted-foreground)]">
                  <span dir="ltr">#{c.chunk_index}</span>
                  <Badge tone={c.embedded ? 'success' : 'muted'}>{c.embedded ? 'embedded' : 'raw'}</Badge>
                </div>
                <p className="whitespace-pre-wrap text-sm">{c.text}</p>
              </div>
            ))}
          </div>
        )}
      </Dialog>
    </div>
  )
}
