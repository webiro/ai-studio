import { type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode, forwardRef } from 'react'
import { cn } from '@/lib/utils'

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger' | 'outline'
  size?: 'sm' | 'md' | 'icon'
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { className, variant = 'primary', size = 'md', ...props }, ref,
) {
  return (
    <button
      ref={ref}
      className={cn(
        'inline-flex items-center justify-center gap-2 rounded-lg font-medium transition-colors duration-200 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed',
        'focus-visible:outline-2 focus-visible:outline-[var(--ring)] focus-visible:outline-offset-2',
        size === 'sm' && 'h-8 px-3 text-sm',
        size === 'md' && 'h-10 px-4 text-sm',
        size === 'icon' && 'h-9 w-9',
        variant === 'primary' && 'bg-[var(--color-primary)] text-[var(--color-on-primary)] hover:bg-[var(--color-primary-hover)]',
        variant === 'secondary' && 'bg-[var(--muted)] text-[var(--foreground)] hover:bg-[var(--border)]',
        variant === 'ghost' && 'hover:bg-[var(--muted)] text-[var(--foreground)]',
        variant === 'outline' && 'border border-[var(--border)] bg-transparent hover:bg-[var(--muted)]',
        variant === 'danger' && 'bg-[var(--destructive)] text-white hover:opacity-90',
        className,
      )}
      {...props}
    />
  )
})

export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement>>(
  function Input({ className, ...props }, ref) {
    return (
      <input
        ref={ref}
        className={cn(
          'h-10 w-full rounded-lg border border-[var(--border)] bg-[var(--card)] px-3 text-sm text-[var(--foreground)]',
          'placeholder:text-[var(--muted-foreground)] transition-colors focus:border-[var(--ring)]',
          className,
        )}
        {...props}
      />
    )
  },
)

export function Textarea({ className, ...props }: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      className={cn(
        'w-full rounded-lg border border-[var(--border)] bg-[var(--card)] px-3 py-2 text-sm text-[var(--foreground)]',
        'placeholder:text-[var(--muted-foreground)] focus:border-[var(--ring)] min-h-24',
        className,
      )}
      {...props}
    />
  )
}

export function Card({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <div className={cn('rounded-xl border border-[var(--border)] bg-[var(--card)] p-5', className)}>
      {children}
    </div>
  )
}

export function Badge({ tone = 'muted', children }: { tone?: 'muted' | 'success' | 'danger' | 'warning' | 'primary'; children: ReactNode }) {
  return (
    <span className={cn(
      'inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium',
      tone === 'muted' && 'bg-[var(--muted)] text-[var(--muted-foreground)]',
      tone === 'success' && 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400',
      tone === 'danger' && 'bg-red-500/10 text-red-600 dark:text-red-400',
      tone === 'warning' && 'bg-amber-500/10 text-amber-600 dark:text-amber-400',
      tone === 'primary' && 'bg-violet-500/10 text-violet-600 dark:text-violet-300',
    )}>
      {children}
    </span>
  )
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn('animate-pulse rounded-lg bg-[var(--muted)]', className)} />
}

export function Spinner({ className }: { className?: string }) {
  return (
    <span className={cn('inline-block h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent', className)} role="status" aria-label="loading" />
  )
}

export function Field({ label, error, children }: { label: string; error?: string; children: ReactNode }) {
  return (
    <div className="space-y-1.5">
      <label className="block text-sm font-medium text-[var(--foreground)]">{label}</label>
      {children}
      {error && <p className="text-xs text-[var(--destructive)]">{error}</p>}
    </div>
  )
}

export function EmptyState({ icon, title }: { icon?: ReactNode; title: string }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-14 text-[var(--muted-foreground)]">
      {icon}
      <p className="text-sm">{title}</p>
    </div>
  )
}

export function Switch({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label?: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={cn(
        'relative h-6 w-11 rounded-full transition-colors duration-200 cursor-pointer',
        checked ? 'bg-[var(--color-primary)]' : 'bg-[var(--border)]',
      )}
    >
      <span className={cn(
        'absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all duration-200',
        checked ? 'start-[22px]' : 'start-0.5',
      )} />
    </button>
  )
}

export function Dialog({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: ReactNode }) {
  if (!open) return null
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-label={title}>
      <div className="absolute inset-0 bg-black/40" onClick={onClose} />
      <div className="relative z-10 w-full max-w-lg rounded-xl border border-[var(--border)] bg-[var(--card)] p-6 shadow-xl max-h-[85vh] overflow-y-auto">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold">{title}</h2>
          <Button variant="ghost" size="icon" onClick={onClose} aria-label="close">✕</Button>
        </div>
        {children}
      </div>
    </div>
  )
}

export function Select({ className, children, ...props }: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select
      className={cn(
        'h-10 w-full rounded-lg border border-[var(--border)] bg-[var(--card)] px-3 text-sm text-[var(--foreground)]',
        'focus:border-[var(--ring)] cursor-pointer',
        className,
      )}
      {...props}
    >
      {children}
    </select>
  )
}
