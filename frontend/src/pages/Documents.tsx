import { useTranslation } from 'react-i18next'
import { Card, EmptyState } from '@/components/ui/primitives'
import { FileText } from 'lucide-react'

export default function Documents() {
  const { t } = useTranslation()
  return (
    <div className="space-y-5">
      <h1 className="text-xl font-bold">{t('nav.documents')}</h1>
      <Card>
        <EmptyState icon={<FileText size={36} aria-hidden />} title={t('dashboard.noData')} />
      </Card>
    </div>
  )
}
