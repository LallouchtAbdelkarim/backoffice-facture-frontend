import { useEffect, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Download, FilterX, ScrollText } from 'lucide-react'
import { Alert, Avatar, Badge, Button, Card, CardHeader, EmptyState, PageHeading, Pagination, SearchInput, TableSkeleton, type Tone } from '../../components/ui'
import { AUDIT_PAGE_SIZE, auditApi } from '../../services/api/audit'
import { toApiError } from '../../services/api/client'
import type { AuditEntry } from '../../services/api/types'
import { formatDate } from '../users/shared'
import '../users/users-page.css'
import './audit-page.css'

const COLUMNS = 5
const actionLabels: Record<string, [label: string, tone: Tone]> = {
  'auth.login': ['Connexion', 'gray'], 'auth.logout': ['Déconnexion', 'gray'],
  'user.created': ['Agent créé', 'green'], 'user.updated': ['Agent modifié', 'blue'], 'user.activated': ['Agent activé', 'green'], 'user.deactivated': ['Agent désactivé', 'red'],
  'user.profiles_changed': ['Profil de l’agent modifié', 'blue'], 'user.password_reset': ['Mot de passe réinitialisé', 'amber'], 'user.password_changed': ['Mot de passe modifié', 'amber'],
  'profile.created': ['Profil créé', 'green'], 'profile.updated': ['Profil modifié', 'blue'], 'profile.roles_changed': ['Permissions du profil modifiées', 'amber'],
  'settings.sms_updated': ['Paramètres SMS modifiés', 'amber'], 'settings.sms_tested': ['Test du serveur SMS', 'blue'], 'settings.email_updated': ['Paramètres Email modifiés', 'amber'], 'settings.email_tested': ['Test du serveur SMTP', 'blue'],
  'template.sms_created': ['Modèle SMS créé', 'green'], 'template.sms_updated': ['Modèle SMS modifié', 'blue'], 'template.sms_activated': ['Modèle SMS activé', 'green'], 'template.sms_deactivated': ['Modèle SMS désactivé', 'red'],
  'template.email_created': ['Modèle Email créé', 'green'], 'template.email_updated': ['Modèle Email modifié', 'blue'], 'template.email_activated': ['Modèle Email activé', 'green'], 'template.email_deactivated': ['Modèle Email désactivé', 'red'],
  'campaign.created': ['Campagne créée', 'green'], 'campaign.updated': ['Campagne modifiée', 'blue'], 'campaign.prepared': ['Préparation relancée', 'blue'], 'campaign.validated': ['Campagne validée', 'green'],
  'campaign.scheduled': ['Campagne programmée', 'amber'], 'campaign.unscheduled': ['Programmation retirée', 'gray'], 'campaign.executed': ['Envoi lancé', 'amber'], 'campaign.paused': ['Campagne en pause', 'amber'], 'campaign.resumed': ['Envoi repris', 'blue'], 'campaign.completed': ['Campagne terminée', 'green'], 'campaign.cancelled': ['Campagne annulée', 'red'],
  'bootstrap.admin_created': ['Premier administrateur créé', 'green'], 'dev.test_agent_created': ['Agent de test créé', 'gray'],
}
const objectTypes: Record<string, string> = { user: 'Agent', profile: 'Profil', settings: 'Paramètres', template: 'Modèle', campaign: 'Campagne' }
const objectNames: Record<string, string> = { sms: 'Serveur SMS', email: 'Serveur Email' }
const detailLabels: Record<string, string> = { code: 'Code', profileCodes: 'Profils', roleCodes: 'Permissions', name: 'Nom', reference: 'Référence', recipients: 'Destinataires', definitive: 'Définitive', at: 'Date', active: 'Actif', rotated: 'Secrets changés', success: 'Réussi' }
const actionLabel = (action: string) => actionLabels[action]?.[0] ?? action
const actionGroups: Record<string, string> = { auth: 'Authentification', user: 'Agents', profile: 'Profils', settings: 'Paramètres', template: 'Modèles', campaign: 'Campagnes', bootstrap: 'Système', dev: 'Système' }

function Details({ details }: { details: AuditEntry['details'] }) {
  const entries = Object.entries(details)
  if (!entries.length) return <span className="audit-none">—</span>
  return <div className="audit-details">{entries.map(([key, value]) => {
    const values = Array.isArray(value) ? value.map(String) : [typeof value === 'boolean' ? (value ? 'oui' : 'non') : String(value)]
    const shown = values.slice(0, 3)
    return <div key={key}><span>{detailLabels[key] ?? key}</span>{shown.map(item => <span key={item} className="permission-chip">{item}</span>)}{values.length > shown.length && <span className="audit-more" title={values.join(', ')}>+{values.length - shown.length}</span>}</div>
  })}</div>
}

export function AuditPage() {
  const [search, setSearch] = useState('')
  const [debounced, setDebounced] = useState('')
  const [action, setAction] = useState('')
  const [actorId, setActorId] = useState('')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [page, setPage] = useState(1)
  useEffect(() => { const timeout = setTimeout(() => { setDebounced(search); setPage(1) }, 300); return () => clearTimeout(timeout) }, [search])
  const filters = useQuery({ queryKey: ['audit', 'filters'], queryFn: auditApi.filters, retry: false })
  const params = { page, search: debounced || undefined, action: action || undefined, actorId: actorId || undefined, from: from || undefined, to: to || undefined }
  const query = useQuery({ queryKey: ['audit', params], queryFn: () => auditApi.list(params), retry: false, placeholderData: previous => previous })
  const rows = query.data?.items ?? []
  const total = query.data?.pagination.total ?? 0
  const filtered = Boolean(debounced || action || actorId || from || to)
  const invalidRange = Boolean(from && to && from > to)
  const modules = [...new Set((filters.data?.actions ?? []).map(item => item.split('.')[0]))]
  function reset() { setSearch(''); setDebounced(''); setAction(''); setActorId(''); setFrom(''); setTo(''); setPage(1) }
  function change<T>(setter: (value: T) => void) { return (value: T) => { setter(value); setPage(1) } }
  const [exporting, setExporting] = useState(false)
  const [exportError, setExportError] = useState('')
  async function exportAll() {
    setExporting(true); setExportError('')
    try { download(await auditApi.all({ search: debounced || undefined, action: action || undefined, actorId: actorId || undefined, from: from || undefined, to: to || undefined }), 'journal-actions.csv') }
    catch (error) { setExportError(toApiError(error).message) }
    finally { setExporting(false) }
  }
  function exportPage() { download(rows, `journal-actions-page-${page}.csv`) }
  function download(rows: AuditEntry[], filename: string) {
    const header = ['Date', 'Acteur', 'Email', 'Action', 'Ressource', 'IP']
    const lines = rows.map(row => [row.createdAt, row.actor?.name ?? 'Système', row.actor?.email ?? '', actionLabel(row.action), `${objectTypes[row.objectType ?? ''] ?? row.objectType ?? ''} ${row.objectLabel ?? row.objectId ?? ''}`.trim(), row.ip ?? ''])
    const csv = [header, ...lines].map(line => line.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(';')).join('\r\n')
    const link = document.createElement('a')
    link.href = URL.createObjectURL(new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8' }))
    link.download = filename
    link.click()
    URL.revokeObjectURL(link.href)
  }
  return <div className="audit-page">
    <PageHeading title="Journal d’actions" subtitle="Historique en lecture seule des actions de gestion : qui a fait quoi, et quand. Aucun mot de passe ni secret n’y figure." action={rows.length ? <div className="audit-exports"><Button variant="secondary" onClick={exportPage}><Download size={16} aria-hidden="true" />Exporter la page (CSV)</Button><Button variant="secondary" disabled={exporting} onClick={() => void exportAll()}><Download size={16} aria-hidden="true" />{exporting ? 'Export…' : 'Tout exporter (CSV)'}</Button></div> : undefined} />
    <Card className="card-flush">
      <CardHeader title="Événements" description="Les plus récents d’abord." action={<Badge tone="gray" value={`${total} événement(s)`} />} />
      <div className="toolbar">
        <SearchInput label="Rechercher dans le journal" placeholder="Acteur, action ou ressource…" value={search} onChange={setSearch} />
        <select aria-label="Filtrer par action" value={action} disabled={!filters.data} onChange={event => change(setAction)(event.target.value)}>
          <option value="">Toutes les actions</option>
          {modules.map(module => <optgroup key={module} label={actionGroups[module] ?? module}><option value={module}>Toutes : {actionGroups[module] ?? module}</option>{filters.data?.actions.filter(item => item.split('.')[0] === module).map(item => <option key={item} value={item}>{actionLabel(item)}</option>)}</optgroup>)}
        </select>
        <select aria-label="Filtrer par acteur" value={actorId} disabled={!filters.data} onChange={event => change(setActorId)(event.target.value)}>
          <option value="">Tous les acteurs</option>{filters.data?.actors.map(actor => <option key={actor.id} value={actor.id}>{actor.name || actor.email}</option>)}
        </select>
        <label className="audit-date"><span>Du</span><input className="input" type="date" value={from} max={to || undefined} onChange={event => change(setFrom)(event.target.value)} /></label>
        <label className="audit-date"><span>Au</span><input className="input" type="date" value={to} min={from || undefined} onChange={event => change(setTo)(event.target.value)} /></label>
        {filtered && <Button variant="ghost" size="sm" onClick={reset}><FilterX size={15} aria-hidden="true" />Réinitialiser</Button>}
      </div>
      {exportError && <div className="users-inline-alert"><Alert tone="danger">Export : {exportError}</Alert></div>}
      {invalidRange && <div className="users-inline-alert"><Alert tone="warning">La date de début doit précéder la date de fin.</Alert></div>}
      {filters.error && <div className="users-inline-alert"><Alert tone="danger">Filtres : {toApiError(filters.error).message}</Alert></div>}
      {query.error && !query.data ? <div className="users-inline-alert"><Alert tone="danger" action={<Button size="sm" variant="secondary" onClick={() => void query.refetch()}>Réessayer</Button>}>{toApiError(query.error).message}</Alert></div>
        : <div className="table-wrap" aria-busy={query.isFetching}><table className="audit-table">
          <thead><tr><th>Date</th><th>Acteur</th><th>Action</th><th>Ressource</th><th className="col-hide-md">Détails</th></tr></thead>
          {query.isPending ? <TableSkeleton columns={COLUMNS} rows={8} columnClasses={[undefined, undefined, undefined, undefined, 'col-hide-md']} /> : rows.length ? <tbody className={query.isPlaceholderData ? 'is-stale' : ''}>{rows.map(entry => {
            const [label, tone] = actionLabels[entry.action] ?? [entry.action, 'gray' as Tone]
            return <tr key={entry.id}>
              <td className="users-date"><time dateTime={entry.createdAt}>{formatDate(entry.createdAt, true)}</time></td>
              <td>{entry.actor ? <div className="users-identity"><Avatar name={entry.actor.name || entry.actor.email} size="sm" /><div><strong>{entry.actor.name}</strong><small>{entry.actor.email}</small></div></div> : <span className="audit-none">Système</span>}</td>
              <td><span title={entry.action}><Badge tone={tone} value={label} /></span></td>
              <td>{entry.objectType ? <div className="audit-object"><strong>{entry.objectLabel ?? objectNames[entry.objectId ?? ''] ?? entry.objectId ?? '—'}</strong><small>{objectTypes[entry.objectType] ?? entry.objectType}</small></div> : '—'}</td>
              <td className="col-hide-md"><Details details={entry.details} /></td>
            </tr>
          })}</tbody> : <tbody><tr><td colSpan={COLUMNS}>
            {filtered ? <EmptyState icon={FilterX} title="Aucun événement trouvé" description="Aucun événement ne correspond à ces critères." action={<Button variant="secondary" size="sm" onClick={reset}>Réinitialiser les filtres</Button>} />
              : <EmptyState icon={ScrollText} title="Journal vide" description="Les actions de gestion apparaîtront ici dès qu’elles seront effectuées." />}
          </td></tr></tbody>}
        </table></div>}
      {query.data && total > 0 && <Pagination page={page} setPage={setPage} total={total} size={AUDIT_PAGE_SIZE} />}
    </Card>
  </div>
}
