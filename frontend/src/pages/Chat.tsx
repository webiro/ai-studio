import { useTranslation } from 'react-i18next'
import { Card, EmptyState } from '@/components/ui/primitives'
import { MessageSquare } from 'lucide-react'

export default function Chat() {
  const { t } = useTranslation()
  return (
    <div className="space-y-5">
      <h1 className="text-xl font-bold">{t('chat.title')}</h1>
      <Card>
        <EmptyState icon={<MessageSquare size={36} aria-hidden />} title={t('chat.empty')} />
      </Card>
    </div>
  )
}
