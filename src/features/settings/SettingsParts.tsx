import { useId, type ReactNode } from 'react'
import { CheckCircle2, CircleSlash, XCircle } from 'lucide-react'
import { Badge } from '../../components/ui'
import type { LastTest } from '../../services/api/types'
import { formatDate } from '../users/shared'
import './settings-page.css'

export function Section({ title, description, children }: { title: string; description?: string; children: ReactNode }) {
  return <section className="form-section settings-section"><div><h3 className="form-section-title">{title}</h3>{description && <p className="settings-section-desc">{description}</p>}</div>{children}</section>
}

/** Switch used for "Activer le serveur". */
export function Toggle({ checked, onChange, label, description, disabled }: { checked: boolean; onChange: (value: boolean) => void; label: string; description?: string; disabled?: boolean }) {
  const id = useId()
  return <div className="settings-toggle">
    <button id={id} type="button" role="switch" aria-checked={checked} aria-labelledby={`${id}-label`} disabled={disabled} className={`switch ${checked ? 'is-on' : ''}`} onClick={() => onChange(!checked)}><span /></button>
    <div><strong id={`${id}-label`}>{label}</strong>{description && <small>{description}</small>}</div>
  </div>
}

export function StatusBadge({ configured, active }: { configured: boolean; active: boolean }) {
  if (!configured) return <Badge tone="gray" dot value="Non configuré" />
  return active ? <Badge tone="green" dot value="Actif" /> : <Badge tone="amber" dot value="Inactif" />
}

export function LastTestResult({ test }: { test: LastTest | null }) {
  if (!test) return <p className="settings-test-none"><CircleSlash size={16} aria-hidden="true" />Aucun test effectué.</p>
  const Icon = test.success ? CheckCircle2 : XCircle
  return <div className={`settings-test-result ${test.success ? 'is-success' : 'is-failure'}`} role="status"><Icon size={18} aria-hidden="true" /><div><strong>{test.success ? 'Dernier test réussi' : 'Dernier test en échec'}</strong><small>{formatDate(test.at, true)}</small>{test.message && <p>{test.message}</p>}</div></div>
}

/** Secret input: the stored value is never shown. An empty value keeps the stored secret. */
export function secretPlaceholder(stored: boolean) { return stored ? '•••••••• (enregistré)' : '' }
export const secretHint = (stored: boolean) => stored ? 'Laissez vide pour conserver la valeur enregistrée.' : 'Cette valeur ne sera plus affichée après l’enregistrement.'
