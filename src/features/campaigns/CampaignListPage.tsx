import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { FilterX, Megaphone, Plus } from 'lucide-react'
import { Alert, Avatar, Badge, Button, Card, CardHeader, EmptyState, PageHeading, Pagination, SearchInput, TableSkeleton } from '../../components/ui'
import { CAMPAIGN_PAGE_SIZE, campaignsApi } from '../../services/api/campaigns'
import { toApiError } from '../../services/api/client'
import { useAuth } from '../auth/AuthContext'
import { formatDate } from '../users/shared'
import { criteriaParts, isMoving, preparationLabels, statusLabels } from './campaignLabels'
import '../users/users-page.css'
import './campaigns-page.css'

const COLUMNS = 6

export function CampaignListPage() {
  const { can } = useAuth()
  const navigate = useNavigate()
  const [search, setSearch] = useState('')
  const [debounced, setDebounced] = useState('')
  const [status, setStatus] = useState('')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [page, setPage] = useState(1)
  useEffect(() => { const timeout = setTimeout(() => { setDebounced(search); setPage(1) }, 300); return () => clearTimeout(timeout) }, [search])
  const params = { page, search: debounced || undefined, status: status || undefined, from: from || undefined, to: to || undefined }
  const query = useQuery({ queryKey: ['campaigns', params], queryFn: () => campaignsApi.list(params), retry: false, placeholderData: previous => previous, refetchInterval: current => current.state.data?.items.some(isMoving) ? 3000 : false })
  const rows = query.data?.items ?? []
  const total = query.data?.pagination.total ?? 0
  const filtered = Boolean(debounced || status || from || to)
  const invalidRange = Boolean(from && to && from > to)
  function reset() { setSearch(''); setDebounced(''); setStatus(''); setFrom(''); setTo(''); setPage(1) }
  function change<T>(setter: (value: T) => void) { return (value: T) => { setter(value); setPage(1) } }
  const canCreate = can('campaigns.create')
  return <div className="campaigns-page">
    <PageHeading title="Campagnes" subtitle="Préparez, validez et programmez l’envoi des notifications de factures impayées." action={canCreate ? <Link className="btn btn-primary" to="/campagnes/nouvelle"><Plus size={16} aria-hidden="true" /> Nouvelle campagne</Link> : undefined} />
    <Card className="card-flush">
      <CardHeader title="Toutes les campagnes" description="Les plus récentes d’abord." action={<Badge tone="gray" value={`${total} campagne(s)`} />} />
      <div className="toolbar">
        <SearchInput label="Rechercher une campagne" placeholder="Nom ou référence…" value={search} onChange={setSearch} />
        <select aria-label="Filtrer par statut" value={status} onChange={event => change(setStatus)(event.target.value)}>
          <option value="">Tous les statuts</option>{Object.entries(statusLabels).map(([code, [label]]) => <option key={code} value={code}>{label}</option>)}
        </select>
        <label className="audit-date"><span>Du</span><input className="input" type="date" aria-label="Créée à partir du" value={from} max={to || undefined} onChange={event => change(setFrom)(event.target.value)} /></label>
        <label className="audit-date"><span>Au</span><input className="input" type="date" aria-label="Créée jusqu’au" value={to} min={from || undefined} onChange={event => change(setTo)(event.target.value)} /></label>
        {filtered && <Button variant="ghost" size="sm" onClick={reset}><FilterX size={15} aria-hidden="true" />Réinitialiser</Button>}
      </div>
      {invalidRange && <div className="users-inline-alert"><Alert tone="warning">La date de début doit précéder la date de fin.</Alert></div>}
      {query.error && !query.data ? <div className="users-inline-alert"><Alert tone="danger" action={<Button size="sm" variant="secondary" onClick={() => void query.refetch()}>Réessayer</Button>}>{toApiError(query.error).message}</Alert></div>
        : <div className="table-wrap" aria-busy={query.isFetching}><table className="campaigns-table">
          <thead><tr><th>Campagne</th><th>Statut</th><th className="col-hide-md">Sélection</th><th>Destinataires</th><th className="col-hide-md">Créée</th><th className="col-hide-md">Programmation</th></tr></thead>
          {query.isPending ? <TableSkeleton columns={COLUMNS} rows={5} columnClasses={[undefined, undefined, 'col-hide-md', undefined, 'col-hide-md', 'col-hide-md']} /> : rows.length ? <tbody className={query.isPlaceholderData ? 'is-stale' : ''}>{rows.map(campaign => {
            const [label, tone] = statusLabels[campaign.status]
            const [prepLabel, prepTone] = preparationLabels[campaign.preparation.status]
            return <tr key={campaign.id} className="row-link" onClick={event => { if (!(event.target as HTMLElement).closest('a')) navigate(`/campagnes/${campaign.id}`) }}>
              <td><div className="campaign-name"><Link className="table-link" to={`/campagnes/${campaign.id}`}>{campaign.name}</Link><small>{campaign.reference}</small></div></td>
              <td><Badge dot tone={tone} value={label} />{campaign.status === 'created' && <small className="users-sub">Préparation : <span className={`prep-${prepTone}`}>{prepLabel.toLowerCase()}</span></small>}</td>
              <td className="col-hide-md campaign-criteria">{criteriaParts(campaign.criteria).map(part => <span key={part} className="permission-chip">{part}</span>)}</td>
              <td><div className="campaign-volumes"><strong>{campaign.volumes.ready}</strong><span>prêts sur {campaign.volumes.total}</span>{campaign.sending && campaign.sending.total > 0 && campaign.status !== 'created' && campaign.status !== 'validated' && campaign.status !== 'scheduled' && <small className="users-sub">{campaign.sending.accepted} / {campaign.sending.total} acceptés</small>}{campaign.volumes.anomalies > 0 && <Badge tone="amber" value={`${campaign.volumes.anomalies} anomalie(s)`} />}</div></td>
              <td className="col-hide-md"><div className="users-identity"><Avatar name={campaign.creator?.name ?? '?'} size="sm" /><div><strong>{campaign.creator?.name ?? '—'}</strong><small>{formatDate(campaign.createdAt)}</small></div></div></td>
              <td className="col-hide-md users-date">{campaign.scheduledAt ? formatDate(campaign.scheduledAt, true) : '—'}</td>
            </tr>
          })}</tbody> : <tbody><tr><td colSpan={COLUMNS}>
            {filtered ? <EmptyState icon={FilterX} title="Aucune campagne trouvée" description="Aucune campagne ne correspond à ces critères." action={<Button variant="secondary" size="sm" onClick={reset}>Réinitialiser les filtres</Button>} />
              : <EmptyState icon={Megaphone} title="Aucune campagne" description="Créez une campagne pour notifier les clients ayant une facture impayée." action={canCreate ? <Link className="btn btn-primary btn-sm" to="/campagnes/nouvelle"><Plus size={15} aria-hidden="true" />Nouvelle campagne</Link> : undefined} />}
          </td></tr></tbody>}
        </table></div>}
      {query.data && total > 0 && <Pagination page={page} setPage={setPage} total={total} size={CAMPAIGN_PAGE_SIZE} />}
    </Card>
  </div>
}
