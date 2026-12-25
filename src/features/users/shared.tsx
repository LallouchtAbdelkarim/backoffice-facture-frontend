import { useId, useState } from 'react'
import { ArrowDown, ArrowUp, ArrowUpDown, Eye, EyeOff, Wand2 } from 'lucide-react'
import { IconButton } from '../../components/ui'

export const permissionCategories: Record<string, string> = {
  audit: 'Audit', campaigns: 'Campagnes', dashboard: 'Dashboard', email: 'Suivi e-mails', email_settings: 'Paramètres Email', email_templates: 'Modèles Email',
  profiles: 'Profils', roles: 'Rôles', sms: 'Suivi SMS', sms_settings: 'Paramètres SMS', sms_templates: 'Modèles SMS', users: 'Agents',
}
const actions: Record<string, string> = {
  read: 'Consulter', create: 'Créer', update: 'Modifier', manage: 'Gérer', test: 'Tester', execute: 'Exécuter', pause: 'Mettre en pause', resume: 'Reprendre',
  schedule: 'Programmer', validate: 'Valider', assign_profiles: 'Attribuer un profil', assign_roles: 'Attribuer des permissions', change_status: 'Activer ou désactiver', reset_password: 'Réinitialiser le mot de passe',
}
/** French label of the action part of a permission code, such as "users.reset_password". */
export const permissionLabel = (code: string) => { const action = code.slice(code.indexOf('.') + 1); return actions[action] ?? action.replace(/_/g, ' ') }
export const categoryLabel = (category: string) => permissionCategories[category] ?? category

export function groupBy<T>(items: T[], key: (item: T) => string): [string, T[]][] {
  const groups = new Map<string, T[]>()
  for (const item of items) { const name = key(item); groups.set(name, [...(groups.get(name) ?? []), item]) }
  return [...groups.entries()].sort(([a], [b]) => categoryLabel(a).localeCompare(categoryLabel(b), 'fr'))
}

export const formatDate = (value: string | null, withTime = false) => value ? new Date(value).toLocaleString('fr-FR', withTime ? { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' } : { day: '2-digit', month: 'short', year: 'numeric' }) : '—'

export type SortState<K extends string> = { key: K; direction: 'asc' | 'desc' }
export function SortHeader<K extends string>({ label, column, sort, onSort, className }: { label: string; column: K; sort: SortState<K>; onSort: (next: SortState<K>) => void; className?: string }) {
  const active = sort.key === column
  const Icon = !active ? ArrowUpDown : sort.direction === 'asc' ? ArrowUp : ArrowDown
  return <th className={className} aria-sort={active ? (sort.direction === 'asc' ? 'ascending' : 'descending') : 'none'}>
    <button type="button" className="sort-button" onClick={() => onSort({ key: column, direction: active && sort.direction === 'asc' ? 'desc' : 'asc' })}>{label}<Icon size={13} aria-hidden="true" /></button>
  </th>
}

const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789'
export function generatePassword(length = 16) {
  const values = crypto.getRandomValues(new Uint32Array(length))
  const body = Array.from(values, value => alphabet[value % alphabet.length]).join('')
  return `${body.slice(0, 4)}-${body.slice(4, 8)}-${body.slice(8, 12)}-${body.slice(12)}`
}

/** Temporary password input with show/hide and a generator. The buttons stay outside the label so the field keeps its exact accessible name. */
export function TemporaryPasswordField({ label, hint }: { label: string; hint: string }) {
  const id = useId()
  const [value, setValue] = useState('')
  const [visible, setVisible] = useState(false)
  return <div className="field">
    <label htmlFor={id}>{label}</label>
    <div className="input-group">
      <input id={id} name="password" required minLength={12} type={visible ? 'text' : 'password'} autoComplete="new-password" value={value} onChange={event => setValue(event.target.value)} aria-describedby={`${id}-hint`} />
      <span className="input-group-actions">
        <IconButton label={visible ? 'Masquer le mot de passe' : 'Afficher le mot de passe'} icon={visible ? EyeOff : Eye} onClick={() => setVisible(!visible)} />
        <IconButton label="Générer un mot de passe" icon={Wand2} onClick={() => { setValue(generatePassword()); setVisible(true) }} />
      </span>
    </div>
    <span className="field-hint" id={`${id}-hint`}>{hint}</span>
  </div>
}
