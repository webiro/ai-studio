import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { LayoutDashboard, FolderKanban, FileText, MessageSquare, FlaskConical, Settings2, Bot, LogOut, Moon, Sun, Languages } from 'lucide-react'
import { useAuth } from '@/stores/AuthContext'
import { useTheme } from '@/stores/ThemeContext'
import i18n from '@/i18n'
import { Button } from '@/components/ui/primitives'
import { cn } from '@/lib/utils'

const items = [
  { to: '/', key: 'nav.dashboard', icon: LayoutDashboard },
  { to: '/projects', key: 'nav.projects', icon: FolderKanban },
  { to: '/documents', key: 'nav.documents', icon: FileText },
  { to: '/chat', key: 'nav.chat', icon: MessageSquare },
  { to: '/evaluation', key: 'nav.evaluation', icon: FlaskConical },
  { to: '/providers', key: 'nav.providers', icon: Bot },
  { to: '/settings', key: 'nav.settings', icon: Settings2 },
]

export default function PanelLayout() {
  const { t } = useTranslation()
  const { user, logout } = useAuth()
  const { theme, toggle } = useTheme()
  const navigate = useNavigate()

  async function doLogout() {
    await logout()
    navigate('/login')
  }

  function switchLang() {
    const next = i18n.language === 'fa' ? 'en' : 'fa'
    i18n.changeLanguage(next)
    localStorage.setItem('lang', next)
  }

  return (
    <div className="flex min-h-screen bg-[var(--background)]">
      {/* Sidebar */}
      <aside className="flex w-60 shrink-0 flex-col border-e border-[var(--border)] bg-[var(--card)] max-md:hidden">
        <div className="flex items-center gap-2 px-5 py-5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[var(--color-primary)] text-[var(--color-on-primary)] font-bold">AI</div>
          <div>
            <p className="text-sm font-bold leading-4">{t('app.name')}</p>
            <p className="text-[11px] text-[var(--muted-foreground)]">{t('app.tagline')}</p>
          </div>
        </div>
        <nav className="flex-1 space-y-1 px-3" aria-label="main">
          {items.map(({ to, key, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/'}
              className={({ isActive }) => cn(
                'flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors duration-150',
                isActive
                  ? 'bg-[var(--color-primary)]/10 font-semibold text-[var(--color-primary)]'
                  : 'text-[var(--muted-foreground)] hover:bg-[var(--muted)] hover:text-[var(--foreground)]',
              )}
            >
              <Icon className="h-4.5 w-4.5" size={18} strokeWidth={1.8} aria-hidden />
              {t(key)}
            </NavLink>
          ))}
        </nav>
        <div className="border-t border-[var(--border)] p-3">
          <p className="px-3 pb-2 text-xs text-[var(--muted-foreground)]">{user?.email}</p>
          <Button variant="ghost" className="w-full justify-start" onClick={doLogout}>
            <LogOut size={16} strokeWidth={1.8} aria-hidden /> {t('nav.logout')}
          </Button>
        </div>
      </aside>

      {/* Main */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center justify-between border-b border-[var(--border)] bg-[var(--card)] px-5 py-3">
          <div className="flex items-center gap-2 md:hidden">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--color-primary)] text-[var(--color-on-primary)] text-xs font-bold">AI</div>
            <span className="font-bold">{t('app.name')}</span>
          </div>
          <div className="flex items-center gap-1.5 ms-auto">
            <Button variant="ghost" size="icon" onClick={switchLang} aria-label={t('lang.switch')} title={t('lang.switch')}>
              <Languages size={16} strokeWidth={1.8} aria-hidden />
            </Button>
            <Button variant="ghost" size="icon" onClick={toggle} aria-label={t(`theme.${theme === 'dark' ? 'light' : 'dark'}`)}>
              {theme === 'dark' ? <Sun size={16} strokeWidth={1.8} aria-hidden /> : <Moon size={16} strokeWidth={1.8} aria-hidden />}
            </Button>
            <Button variant="ghost" size="icon" onClick={doLogout} className="md:hidden" aria-label={t('nav.logout')}>
              <LogOut size={16} strokeWidth={1.8} aria-hidden />
            </Button>
          </div>
        </header>

        {/* Mobile nav */}
        <nav className="flex gap-1 overflow-x-auto border-b border-[var(--border)] bg-[var(--card)] px-3 py-2 md:hidden" aria-label="mobile">
          {items.map(({ to, key, icon: Icon }) => (
            <NavLink key={to} to={to} end={to === '/'}
              className={({ isActive }) => cn(
                'flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs',
                isActive ? 'bg-[var(--color-primary)]/10 font-semibold text-[var(--color-primary)]' : 'text-[var(--muted-foreground)]',
              )}>
              <Icon size={14} aria-hidden /> {t(key)}
            </NavLink>
          ))}
        </nav>

        <main className="flex-1 p-5">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
