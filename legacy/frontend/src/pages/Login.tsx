import { type FormEvent, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useAuth, hasToken } from '@/stores/AuthContext'
import { Button, Card, Field, Input } from '@/components/ui/primitives'

export default function Login() {
  const { t } = useTranslation()
  const { login } = useAuth()
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  if (hasToken()) {
    navigate('/')
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    setError('')
    try {
      await login(email, password)
      navigate('/')
    } catch (err: any) {
      setError(err?.errors?.email?.[0] || t('auth.loginFailed'))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-[var(--background)] p-4">
      <Card className="w-full max-w-sm">
        <div className="mb-6 text-center">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-[var(--color-primary)] text-lg font-bold text-[var(--color-on-primary)]">AI</div>
          <h1 className="text-xl font-bold">{t('app.name')}</h1>
          <p className="text-sm text-[var(--muted-foreground)]">{t('auth.subtitle')}</p>
        </div>
        <form onSubmit={onSubmit} className="space-y-4">
          <Field label={t('auth.email')}>
            <Input type="email" dir="ltr" value={email} onChange={e => setEmail(e.target.value)} required autoComplete="email" />
          </Field>
          <Field label={t('auth.password')}>
            <Input type="password" dir="ltr" value={password} onChange={e => setPassword(e.target.value)} required autoComplete="current-password" />
          </Field>
          {error && <p className="text-sm text-[var(--destructive)]" role="alert">{error}</p>}
          <Button type="submit" className="w-full" disabled={busy}>
            {t('auth.login')}
          </Button>
        </form>
      </Card>
    </div>
  )
}
