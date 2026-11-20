import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useParams, Link } from 'react-router-dom'
import { api } from '@/lib/api'
import { Badge, Card, Skeleton } from '@/components/ui/primitives'
import { ArrowRight } from 'lucide-react'

type Project = { id: number; name: string; slug: string; description: string | null; is_active: boolean; documents_count?: number; settings?: Record<string, unknown> | null; qdrant_collection?: string | null }

export default function ProjectDetail() {
  const { id } = useParams()
  const { t } = useTranslation()
  const [project, setProject] = useState<Project | null>(null)

  useEffect(() => {
    api.get<{ data: Project }>(`/api/v1/projects/${id}`).then(r => setProject(r.data)).catch(() => setProject(null))
  }, [id])

  if (!project) return <Skeleton className="h-48" />

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-3">
        <Link to="/projects" className="inline-flex h-9 w-9 items-center justify-center rounded-lg hover:bg-[var(--muted)]" aria-label="back">
          <ArrowRight size={18} aria-hidden className="rtl:rotate-180" />
        </Link>
        <h1 className="text-xl font-bold">{project.name}</h1>
        <Badge tone={project.is_active ? 'success' : 'muted'}>{project.is_active ? t('projects.active') : t('projects.inactive')}</Badge>
      </div>

      <Card className="space-y-2 text-sm">
        <p className="text-[var(--muted-foreground)]">{project.description || '—'}</p>
        <p className="text-xs text-[var(--muted-foreground)]" dir="ltr">{t('projects.slug')}: {project.slug}</p>
        <p className="text-xs text-[var(--muted-foreground)]">{t('projects.docsCount')}: {project.documents_count ?? 0}</p>
        {project.qdrant_collection && <p className="text-xs text-[var(--muted-foreground)]" dir="ltr">Collection: {project.qdrant_collection}</p>}
      </Card>
    </div>
  )
}
