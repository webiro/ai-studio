import { useEffect, useRef, useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { api } from '@/lib/api'
import { Badge, Button, Card, EmptyState, Input, Select, Spinner } from '@/components/ui/primitives'
import { Send, Trash2 } from 'lucide-react'

type Source = { id: number; score: number; text: string; document: string | null; location: number | string | null }
type Msg = { role: 'user' | 'assistant'; content: string; sources?: Source[]; has_evidence?: boolean; latency_ms?: number }

type ProjectLite = { id: number; name: string }

export default function Chat() {
  const { t } = useTranslation()
  const [projects, setProjects] = useState<ProjectLite[]>([])
  const [projectId, setProjectId] = useState('')
  const [conversationId, setConversationId] = useState<number | null>(null)
  const [messages, setMessages] = useState<Msg[]>([])
  const [question, setQuestion] = useState('')
  const [busy, setBusy] = useState(false)

  const endRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    api.get<{ data: { data: ProjectLite[] } }>('/api/v1/projects?per_page=100').then(r => {
      setProjects(r.data.data)
      if (r.data.data.length) setProjectId(String(r.data.data[0].id))
    }).catch(() => setProjects([]))
  }, [])

  useEffect(() => { endRef.current?.scrollIntoView({ behavior: 'smooth' }) }, [messages])

  function clearChat() {
    setMessages([])
    setConversationId(null)
  }

  async function send(e: FormEvent) {
    e.preventDefault()
    const q = question.trim()
    if (!q || !projectId || busy) return
    setQuestion('')
    setMessages(m => [...m, { role: 'user', content: q }])
    setBusy(true)
    try {
      const res = await api.post<{ data: { conversation_id: number; answer: string; sources: Source[]; has_evidence: boolean; latency_ms: number } }>(
        `/api/v1/projects/${projectId}/chat`, { question: q, conversation_id: conversationId ?? undefined })
      const d = res.data
      setConversationId(d.conversation_id)
      setMessages(m => [...m, { role: 'assistant', content: d.answer, sources: d.sources, has_evidence: d.has_evidence, latency_ms: d.latency_ms }])
    } catch (err: any) {
      setMessages(m => [...m, { role: 'assistant', content: `⚠ ${err?.message ?? 'error'}` }])
    } finally { setBusy(false) }
  }

  return (
    <div className="flex h-[calc(100vh-7.5rem)] flex-col gap-4">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-xl font-bold">{t('chat.title')}</h1>
        <Select className="w-56" value={projectId} onChange={e => { setProjectId(e.target.value); clearChat() }} aria-label="project">
          {projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
        </Select>
        <Button variant="ghost" size="sm" onClick={clearChat} aria-label={t('chat.clear')}><Trash2 size={14} aria-hidden /> {t('chat.clear')}</Button>
      </div>

      <Card className="flex flex-1 flex-col gap-3 overflow-y-auto">
        {messages.length === 0 ? (
          <EmptyState title={t('chat.empty')} />
        ) : messages.map((m, i) => (
          <div key={i} className={m.role === 'user' ? 'self-start max-w-[85%] rounded-xl bg-[var(--muted)] px-4 py-2.5 text-sm'
            : 'self-end max-w-[90%] rounded-xl bg-violet-500/10 px-4 py-2.5 text-sm'}>
            {m.role === 'assistant' && m.has_evidence === false && <Badge tone="warning">?</Badge>}
            <p className="whitespace-pre-wrap">{m.content}</p>
            {m.sources && m.sources.length > 0 && (
              <details className="mt-2">
                <summary className="cursor-pointer text-xs font-medium text-[var(--color-primary)]">{t('chat.sources')} ({m.sources.length})</summary>
                <div className="mt-2 space-y-1.5">
                  {m.sources.map((s, si) => (
                    <div key={s.id} className="rounded-lg bg-[var(--card)] p-2 text-xs">
                      <p className="font-medium" dir="auto">
                        [{si}] {s.document ?? '—'}{s.location != null && ` · p/${s.location}`} · {s.score}
                      </p>
                      <p className="mt-1 line-clamp-3 text-[var(--muted-foreground)]">{s.text}</p>
                    </div>
                  ))}
                </div>
              </details>
            )}
            {m.latency_ms !== undefined && <p className="mt-1 text-[10px] text-[var(--muted-foreground)]" dir="ltr">{t('chat.latency')}: {m.latency_ms}ms</p>}
          </div>
        ))}
        {busy && <div className="self-end"><Spinner /></div>}
        <div ref={endRef} />
      </Card>

      <form onSubmit={send} className="flex gap-2">
        <Input
          value={question}
          onChange={e => setQuestion(e.target.value)}
          placeholder={t('chat.placeholder')}
          disabled={!projectId || busy}
          aria-label={t('chat.placeholder')}
        />
        <Button type="submit" disabled={!question.trim() || busy || !projectId}>
          <Send size={15} aria-hidden /> {t('chat.send')}
        </Button>
      </form>
    </div>
  )
}
