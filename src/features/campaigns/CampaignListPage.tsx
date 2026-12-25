import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { ChevronRight, FilterX, Megaphone, Plus } from 'lucide-react'
import { Alert, Badge, Button, Card, CardHeader, EmptyState, PageHeading, Pagination, SearchInput, TableSkeleton } from '../../components/ui'
import type { Campaign } from '../../services/api/types'
import { CAMPAIGN_PAGE_SIZE, campaignsApi } from '../../services/api/campaigns'
import { toApiError } from '../../services/api/client'
import { useAuth } from '../auth/AuthContext'
import { formatDate } from '../users/shared'
import { criteriaParts, isMoving, preparationLabels, statusLabels } from './campaignLabels'
import '../users/users-page.css'
import './campaigns-page.css'

const COLUMNS = 6
const STATUS_ORDER = ['created', 'validated', 'scheduled', 'running', 'paused', 'completed', 'failed', 'cancelled'] as const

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
  const counts = query.data?.counts
  const filtered = Boolean(debounced || status || from || to)
  const invalidRange = Boolean(from && to && from > to)
  function reset() { setSearch(''); setDebounced(''); setStatus(''); setFrom(''); setTo(''); setPage(1) }
  function change<T>(setter: (value: T) => void) { return (value: T) => { setter(value); setPage(1) } }
  const canCreate = can('campaigns.create')
  return <div className="campaigns-page">
    <PageHeading title="Campagnes" subtitle="Préparez, validez et programmez l’envoi des notifications de factures impayées." action={canCreate ? <Link className="btn btn-primary" to="/campagnes/nouvelle"><Plus size={16} aria-hidden="true" /> Nouvelle campagne</Link> : undefined} />
    <div className="status-pills" role="group" aria-label="Filtrer par statut">
      <button type="button" className={status === '' ? 'is-active' : ''} aria-pressed={status === ''} onClick={() => change(setStatus)('')}><span>Toutes</span><strong>{counts ? Object.values(counts).reduce((a, b) => a + b, 0) : '—'}</strong></button>
      {STATUS_ORDER.map(key => <button key={key} type="button" className={`${status === key ? 'is-active ' : ''}pill-${statusLabels[key][1]}`} aria-pressed={status === key} onClick={() => change(setStatus)(key)}><span>{statusLabels[key][0]}</span><strong>{counts ? counts[key] : '—'}</strong></button>)}
    </div>
    <Card className="card-flush">
      <CardHeader title="Toutes les campagnes" description="Les plus récentes d’abord." action={<Badge tone="gray" value={`${total} campagne(s)`} />} />
      <div className="toolbar">
        <SearchInput label="Rechercher une campagne" placeholder="Nom ou référence…" value={search} onChange={setSearch} />
        <label className="audit-date"><span>Du</span><input className="input" type="date" aria-label="Créée à partir du" value={from} max={to || undefined} onChange={event => change(setFrom)(event.target.value)} /></label>
        <label className="audit-date"><span>Au</span><input className="input" type="date" aria-label="Créée jusqu’au" value={to} min={from || undefined} onChange={event => change(setTo)(event.target.value)} /></label>
        {filtered && <Button variant="ghost" size="sm" onClick={reset}><FilterX size={15} aria-hidden="true" />Réinitialiser</Button>}
      </div>
      {invalidRange && <div className="users-inline-alert"><Alert tone="warning">La date de début doit précéder la date de fin.</Alert></div>}
      {query.error && !query.data ? <div className="users-inline-alert"><Alert tone="danger" action={<Button size="sm" variant="secondary" onClick={() => void query.refetch()}>Réessayer</Button>}>{toApiError(query.error).message}</Alert></div>
        : <div className="table-wrap" aria-busy={query.isFetching}><table className="campaigns-table">
          <thead><tr><th>Campagne</th><th>Statut</th><th className="col-hide-md">Sélection</th><th>Destinataires et envoi</th><th className="col-hide-md">Créée par</th><th><span className="sr-only">Ouvrir</span></th></tr></thead>
          {query.isPending ? <TableSkeleton columns={COLUMNS} rows={5} columnClasses={[undefined, undefined, 'col-hide-md', undefined, 'col-hide-md', undefined]} /> : rows.length ? <tbody className={query.isPlaceholderData ? 'is-stale' : ''}>{rows.map(campaign => {
            const [label, tone] = statusLabels[campaign.status]
            const [prepLabel, prepTone] = preparationLabels[campaign.preparation.status]
            return <tr key={campaign.id} className="row-link" onClick={event => { if (!(event.target as HTMLElement).closest('a')) navigate(`/campagnes/${campaign.id}`) }}>
              <td><div className="campaign-name"><Link className="table-link" to={`/campagnes/${campaign.id}`}>{campaign.name}</Link><small>{campaign.reference}</small></div></td>
              <td><Badge dot tone={tone} value={label} />{campaign.status === 'created' && <small className="users-sub">Préparation : <span className={`prep-${prepTone}`}>{prepLabel.toLowerCase()}</span></small>}{campaign.scheduledAt && <small className="users-sub">Le {formatDate(campaign.scheduledAt, true)}</small>}</td>
              <td className="col-hide-md"><div className="campaign-criteria">{criteriaParts(campaign.criteria).map(part => <span key={part} className="permission-chip">{part}</span>)}</div></td>
              <td><Volumes campaign={campaign} /></td>
              <td className="col-hide-md"><div className="users-identity"><div><strong>{campaign.creator?.name ?? '—'}</strong><small>{formatDate(campaign.createdAt)}</small></div></div></td>
                            <td className="row-action"><Link className="btn btn-ghost btn-sm" to={`/campagnes/${campaign.id}`} aria-label={`Ouvrir ${campaign.name}`}><ChevronRight size={16} aria-hidden="true" /></Link></td>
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

function Volumes({ campaign }: { campaign: Campaign }) {
  const { volumes, sending } = campaign
  const started = sending && sending.total > 0 && !['created', 'validated', 'scheduled'].includes(campaign.status)
  const part = (n: number) => sending && sending.total ? `${(n / sending.total) * 100}%` : '0%'
  return <div className="campaign-volumes">
    <div className="volume-line"><strong>{volumes.ready}</strong><span>prêts sur {volumes.total}</span>{volumes.anomalies > 0 && <Badge tone="amber" value={`${volumes.anomalies} anomalie(s)`} />}</div>
    {started && sending && <>
      <div className="send-bar" role="img" aria-label={`${sending.accepted} acceptés, ${sending.failed} échoués, ${sending.unknown} inconnus sur ${sending.total}`}>
        <span className="is-ok" style={{ width: part(sending.accepted) }} /><span className="is-ko" style={{ width: part(sending.failed) }} /><span className="is-unknown" style={{ width: part(sending.unknown) }} />
      </div>
      <small className="send-legend"><b className="ok">{sending.accepted}</b> acceptés{sending.failed > 0 && <> · <b className="ko">{sending.failed}</b> échoués</>}{sending.pending + sending.inProgress > 0 && <> · {sending.pending + sending.inProgress} en attente</>}</small>
    </>}
  </div>
}
