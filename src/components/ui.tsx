import { cloneElement, createContext, isValidElement, useCallback, useContext, useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { AlertTriangle, CheckCircle2, ChevronLeft, ChevronRight, Info, Inbox, Search, X, type LucideIcon } from 'lucide-react'
import type { CampaignStatus, SmsStatus } from '../types/domain'

type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'secondary' | 'danger' | 'ghost'; size?: 'md' | 'sm'; loading?: boolean }
export function Button({ children, variant = 'primary', size = 'md', loading = false, className = '', disabled, ...props }: ButtonProps) {
  return <button {...props} disabled={disabled || loading} aria-busy={loading || undefined} className={`btn btn-${variant} ${size === 'sm' ? 'btn-sm' : ''} ${className}`}>{loading && <span className="btn-spinner" aria-hidden="true" />}{children}</button>
}

export function IconButton({ label, icon: Icon, tone, className = '', ...props }: React.ButtonHTMLAttributes<HTMLButtonElement> & { label: string; icon: LucideIcon; tone?: 'danger' | 'success' }) {
  return <button type="button" aria-label={label} title={label} {...props} className={`icon-button ${tone ? `icon-button-${tone}` : ''} ${className}`}><Icon size={16} aria-hidden="true" /></button>
}

export function Card({ children, className = '' }: { children: ReactNode; className?: string }) { return <section className={`card ${className}`}>{children}</section> }

export function CardHeader({ title, description, action }: { title: string; description?: string; action?: ReactNode }) {
  return <div className="card-header"><div><h2>{title}</h2>{description && <p>{description}</p>}</div>{action}</div>
}

export function PageHeading({ title, subtitle, action }: { title: string; subtitle?: string; action?: ReactNode }) {
  return <div className="page-heading"><div><h1>{title}</h1>{subtitle && <p>{subtitle}</p>}</div>{action && <div className="page-heading-actions">{action}</div>}</div>
}

export function Field({ label, error, hint, children, className = '' }: { label: string; error?: string; hint?: string; children: ReactNode; className?: string }) {
  const generated = useId()
  // The label points at the control with htmlFor, so its accessible name is exactly the label text.
  const control = isValidElement<{ id?: string; 'aria-describedby'?: string; 'aria-invalid'?: boolean }>(children) ? children : null
  const id = control?.props.id ?? generated
  const describedBy = error ? `${id}-error` : hint ? `${id}-hint` : undefined
  return <div className={`field ${className}`}>
    <label htmlFor={control ? id : undefined}>{label}</label>
    {control ? cloneElement(control, { id, 'aria-describedby': describedBy, 'aria-invalid': error ? true : undefined }) : children}
    {hint && !error && <span className="field-hint" id={`${id}-hint`}>{hint}</span>}
    {error && <small role="alert" id={`${id}-error`}>{error}</small>}
  </div>
}

export type Tone = 'green' | 'red' | 'amber' | 'blue' | 'gray'
export function Badge({ value, tone, dot = false, className = '' }: { value: CampaignStatus | SmsStatus | string; tone?: Tone; dot?: boolean; className?: string }) {
  const resolved = tone ?? (/Livré|Terminée|Validée|Actif|Succès/.test(value) ? 'green' : /Échoué|erreurs|Annulée|inactif/i.test(value) ? 'red' : /pause|inconnu|attente/i.test(value) ? 'amber' : 'blue')
  return <span className={`badge badge-${resolved} ${dot ? 'badge-dot' : ''} ${className}`}>{value}</span>
}

export function Avatar({ name, size = 'md', square = false }: { name: string; size?: 'md' | 'sm'; square?: boolean }) {
  const initials = name.split(/\s+/).filter(Boolean).slice(0, 2).map(part => part[0]).join('') || '?'
  return <span className={`avatar ${size === 'sm' ? 'avatar-sm' : ''} ${square ? 'avatar-square' : ''}`} aria-hidden="true">{initials}</span>
}

export function Alert({ tone = 'info', children, action }: { tone?: 'info' | 'success' | 'warning' | 'danger'; children: ReactNode; action?: ReactNode }) {
  const Icon = tone === 'success' ? CheckCircle2 : tone === 'info' ? Info : AlertTriangle
  return <div className={`alert alert-${tone}`} role={tone === 'danger' ? 'alert' : 'status'}><Icon size={16} aria-hidden="true" /><div className="alert-body">{children}</div>{action}</div>
}

export function StatCard({ label, value, hint, icon: Icon, tone = 'blue' }: { label: string; value: ReactNode; hint?: string; icon: LucideIcon; tone?: 'blue' | 'green' | 'amber' | 'purple' }) {
  return <div className={`stat stat-${tone}`}><span className="stat-icon"><Icon size={19} aria-hidden="true" /></span><div className="stat-body"><span className="stat-label">{label}</span><span className="stat-value">{value === undefined ? <Skeleton width={44} height={22} /> : value}</span>{hint && <span className="stat-hint">{hint}</span>}</div></div>
}

export function SearchInput({ value, onChange, label, placeholder }: { value: string; onChange: (value: string) => void; label: string; placeholder?: string }) {
  return <div className="search-input"><Search size={16} aria-hidden="true" /><input className="input" type="text" inputMode="search" aria-label={label} placeholder={placeholder} value={value} onChange={event => onChange(event.target.value)} />{value && <IconButton label="Effacer la recherche" icon={X} onClick={() => onChange('')} />}</div>
}

export function EmptyState({ icon: Icon = Inbox, title, description, action }: { icon?: LucideIcon; title: string; description?: string; action?: ReactNode }) {
  return <div className="empty-state"><span className="empty-state-icon"><Icon size={20} aria-hidden="true" /></span><strong>{title}</strong>{description && <p>{description}</p>}{action}</div>
}
export function Empty({ message = 'Aucune donnée disponible.' }: { message?: string }) { return <EmptyState title={message} /> }
export function ErrorState({ error }: { error: unknown }) { return <Alert tone="danger">{error instanceof Error ? error.message : 'Une erreur est survenue.'}</Alert> }
export function Loading({ label = 'Chargement…' }: { label?: string }) { return <div className="page-loader" role="status"><span className="spinner" aria-hidden="true" /><span>{label}</span></div> }
export function Skeleton({ width = '100%', height = 12 }: { width?: number | string; height?: number }) { return <span className="skeleton" style={{ width, height }} /> }
export function TableSkeleton({ columns, rows = 6, columnClasses = [] }: { columns: number; rows?: number; columnClasses?: (string | undefined)[] }) {
  return <tbody aria-hidden="true">{Array.from({ length: rows }, (_, row) => <tr key={row} className="skeleton-row">{Array.from({ length: columns }, (_, column) => <td key={column} className={columnClasses[column]}><Skeleton width={column === 0 ? '70%' : `${40 + ((row + column) % 3) * 15}%`} /></td>)}</tr>)}</tbody>
}

export function Dialog({ title, description, size = 'md', children, onClose }: { title: string; description?: string; size?: 'md' | 'lg' | 'xl'; children: ReactNode; onClose: () => void }) {
  const ref = useRef<HTMLDivElement>(null)
  const titleId = useId()
  const close = useRef(onClose)
  useEffect(() => { close.current = onClose })
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') close.current()
      if (event.key !== 'Tab') return
      const nodes = ref.current?.querySelectorAll<HTMLElement>('button:not(:disabled),input:not(:disabled),select:not(:disabled),textarea:not(:disabled),a[href]')
      if (!nodes?.length) return
      const first = nodes[0], last = nodes[nodes.length - 1]
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus() }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus() }
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [])
  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null
    const overflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const field = ref.current?.querySelector<HTMLElement>('.dialog-body input:not(:disabled),.dialog-body select:not(:disabled),.dialog-body textarea:not(:disabled)')
    ;(field ?? ref.current?.querySelector<HTMLElement>('.dialog-close'))?.focus()
    return () => { document.body.style.overflow = overflow; previous?.focus() }
  }, [])
  return <div className="dialog-backdrop" onMouseDown={event => { if (event.target === event.currentTarget) onClose() }}>
    <div ref={ref} className={`dialog ${size === 'lg' ? 'dialog-lg' : size === 'xl' ? 'dialog-xl' : ''}`} role="dialog" aria-modal="true" aria-labelledby={titleId}>
      <div className="dialog-head"><div><h2 id={titleId}>{title}</h2>{description && <p>{description}</p>}</div><IconButton className="dialog-close" label="Fermer" icon={X} onClick={onClose} /></div>
      <div className="dialog-body">{children}</div>
    </div>
  </div>
}

export function Pagination({ page, setPage, total, size = 8 }: { page: number; setPage: (n: number) => void; total: number; size?: number }) {
  const pages = Math.max(1, Math.ceil(total / size))
  const from = total ? (page - 1) * size + 1 : 0
  const to = Math.min(total, page * size)
  return <nav className="pagination" aria-label="Pagination"><span>{from}–{to} sur {total} résultat(s)</span><div>
    <Button size="sm" variant="secondary" disabled={page <= 1} onClick={() => setPage(page - 1)}><ChevronLeft size={15} aria-hidden="true" />Précédent</Button>
    <span className="pagination-page">{page} / {pages}</span>
    <Button size="sm" variant="secondary" disabled={page >= pages} onClick={() => setPage(page + 1)}>Suivant<ChevronRight size={15} aria-hidden="true" /></Button>
  </div></nav>
}

export function usePage<T>(rows: T[], size = 8) { const [page, setPage] = useState(1); const pages = Math.max(1, Math.ceil(rows.length / size)); const current = Math.min(page, pages); return { page: current, setPage, rows: rows.slice((current - 1) * size, current * size), size } }

/* Toasts */
type Toast = { id: number; tone: 'success' | 'error'; message: string }
const ToastContext = createContext<(message: string, tone?: Toast['tone']) => void>(() => {})
export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([])
  const dismiss = useCallback((id: number) => setToasts(current => current.filter(toast => toast.id !== id)), [])
  const push = useCallback((message: string, tone: Toast['tone'] = 'success') => {
    const id = Date.now() + Math.random()
    setToasts(current => [...current.slice(-2), { id, tone, message }])
    setTimeout(() => dismiss(id), 4500)
  }, [dismiss])
  return <ToastContext.Provider value={push}>{children}<div className="toast-region" role="status" aria-live="polite">{toasts.map(toast => <div key={toast.id} className={`toast toast-${toast.tone}`}>{toast.tone === 'success' ? <CheckCircle2 size={17} aria-hidden="true" /> : <AlertTriangle size={17} aria-hidden="true" />}<span className="toast-body">{toast.message}</span><IconButton label="Fermer la notification" icon={X} onClick={() => dismiss(toast.id)} /></div>)}</div></ToastContext.Provider>
}
export function useToast() { return useContext(ToastContext) }
