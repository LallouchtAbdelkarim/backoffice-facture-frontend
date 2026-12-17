import { useEffect, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { FilterX, MessageSquare } from 'lucide-react'
import { Alert, Badge, Button, Card, CardHeader, EmptyState, PageHeading, Pagination, SearchInput, TableSkeleton } from '../../components/ui'
import { SMS_PAGE_SIZE, smsApi } from '../../services/api/sms'
import { toApiError } from '../../services/api/client'
import type { SendStatus } from '../../services/api/types'
import { formatDate } from '../users/shared'
import { sendStatusLabels } from '../campaigns/campaignLabels'
import '../users/users-page.css'
import '../audit/audit-page.css'
import './sms-page.css'

const ORDER: SendStatus[] = ['en_attente', 'en_cours', 'accepte', 'echoue', 'inconnu']

export function SmsPage() {
  const [search, setSearch] = useState('')
  const [debounced, setDebounced] = useState('')
  const [status, setStatus] = useState<SendStatus | ''>('')
  const [campaignId, setCampaignId] = useState('')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [page, setPage] = useState(1)
  useEffect(() => { const timeout = setTimeout(() => { setDebounced(search); setPage(1) }, 300); return () => clearTimeout(timeout) }, [search])
  const filters = useQuery({ queryKey: ['sms', 'filters'], queryFn: smsApi.filters, retry: false })
  const params = { page, search: debounced || undefined, status: status || undefined, campaignId: campaignId || undefined, from: from || undefined, to: to || undefined }
  const query = useQuery({ queryKey: ['sms', params], queryFn: () => smsApi.list(params), retry: false, placeholderData: previous => previous, refetchInterval: 10_000 })
  const rows = query.data?.items ?? []
  const counts = query.data?.counts
  const total = query.data?.pagination.total ?? 0
  const filtered = Boolean(debounced || status || campaignId || from || to)
  const invalidRange = Boolean(from && to && from > to)
  function reset() { setSearch(''); setDebounced(''); setStatus(''); setCampaignId(''); setFrom(''); setTo(''); setPage(1) }
  function change<T>(setter: (value: T) => void) { return (value: T) => { setter(value); setPage(1) } }
  return <div className="audit-page">
    <PageHeading title="Suivi SMS" subtitle="Un SMS « accepté » a été reçu par le serveur SMS. Ce n’est pas une confirmation de livraison : la version actuelle ne reçoit pas d’accusé de réception." />
    <div className="sms-counters" role="group" aria-label="Filtrer par statut d’envoi">
      <button type="button" className={status === '' ? 'is-active' : ''} aria-pressed={status === ''} onClick={() => change(setStatus)('')}><span>Tous</span><strong>{counts ? Object.values(counts).reduce((a, b) => a + b, 0) : '—'}</strong></button>
      {ORDER.map(key => <button key={key} type="button" className={status === key ? 'is-active' : ''} aria-pressed={status === key} onClick={() => change(setStatus)(key)}><span>{sendStatusLabels[key][0]}</span><strong>{counts ? counts[key] : '—'}</strong></button>)}
    </div>
    <Card className="card-flush">
      <CardHeader title="SMS" description="Les plus récents d’abord. Actualisation automatique toutes les 10 secondes." action={<Badge tone="gray" value={`${total} SMS`} />} />
      <div className="toolbar">
        <SearchInput label="Rechercher un SMS" placeholder="Facture, contrat, client ou campagne…" value={search} onChange={setSearch} />
        <select aria-label="Filtrer par campagne" value={campaignId} disabled={!filters.data} onChange={event => change(setCampaignId)(event.target.value)}>
          <option value="">Toutes les campagnes</option>{filters.data?.campaigns.map(c => <option key={c.id} value={c.id}>{c.reference} · {c.name}</option>)}
        </select>
        <label className="audit-date"><span>Du</span><input className="input" type="date" value={from} max={to || undefined} onChange={event => change(setFrom)(event.target.value)} /></label>
        <label className="audit-date"><span>Au</span><input className="input" type="date" value={to} min={from || undefined} onChange={event => change(setTo)(event.target.value)} /></label>
        {filtered && <Button variant="ghost" size="sm" onClick={reset}><FilterX size={15} aria-hidden="true" />Réinitialiser</Button>}
      </div>
      {invalidRange && <div className="users-inline-alert"><Alert tone="warning">La date de début doit précéder la date de fin.</Alert></div>}
      {query.error && !query.data ? <div className="users-inline-alert"><Alert tone="danger" action={<Button size="sm" variant="secondary" onClick={() => void query.refetch()}>Réessayer</Button>}>{toApiError(query.error).message}</Alert></div>
        : <div className="table-wrap" aria-busy={query.isFetching}><table className="audit-table">
          <thead><tr><th>Facture</th><th>Campagne</th><th>Téléphone</th><th>Statut</th><th>Essais</th><th>Dernier essai</th><th className="col-hide-md">Référence / remarque</th></tr></thead>
          {query.isPending ? <TableSkeleton columns={7} rows={8} columnClasses={[undefined, undefined, undefined, undefined, undefined, undefined, 'col-hide-md']} /> : rows.length ? <tbody>{rows.map(row => {
            const [label, tone] = sendStatusLabels[row.sendStatus]
            return <tr key={row.id}>
              <td><div className="audit-object"><strong>{row.invoiceNumber}</strong><small>{row.clientName ?? row.contractNumber}</small></div></td>
              <td><Link className="table-link" to={`/campagnes/${row.campaign.id}`}>{row.campaign.reference}</Link></td>
              <td>{row.phone ?? '—'}</td>
              <td><div className="sms-status"><Badge tone={tone} value={label} />{row.simulated && <Badge tone="gray" value="Simulé" />}</div></td>
              <td>{row.attempts}</td>
              <td className="users-date">{row.sentAt ? <time dateTime={row.sentAt}>{formatDate(row.sentAt, true)}</time> : '—'}</td>
              <td className="col-hide-md sms-note">{row.providerReference ?? row.message ?? <span className="audit-none">—</span>}</td>
            </tr>
          })}</tbody> : <tbody><tr><td colSpan={7}>
            {filtered ? <EmptyState icon={FilterX} title="Aucun SMS trouvé" description="Aucun SMS ne correspond à ces critères." action={<Button variant="secondary" size="sm" onClick={reset}>Réinitialiser les filtres</Button>} />
              : <EmptyState icon={MessageSquare} title="Aucun SMS à suivre" description="Les SMS apparaîtront ici dès qu’une campagne aura été préparée." />}
          </td></tr></tbody>}
        </table></div>}
      {query.data && total > 0 && <Pagination page={page} setPage={setPage} total={total} size={SMS_PAGE_SIZE} />}
    </Card>
  </div>
}
