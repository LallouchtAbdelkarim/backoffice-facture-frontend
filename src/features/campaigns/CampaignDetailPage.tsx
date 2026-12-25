import { useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { AlertTriangle, ArrowLeft, CalendarClock, CheckCircle2, Download, FileText, FilterX, Pause, Pencil, Play, RefreshCw, Send, Users, XCircle } from 'lucide-react'
import { Alert, Badge, Button, Card, CardHeader, Dialog, EmptyState, Field, Loading, Pagination, SearchInput, StatCard, TableSkeleton, useToast } from '../../components/ui'
import { RECIPIENT_PAGE_SIZE, campaignsApi } from '../../services/api/campaigns'
import { apiFieldErrors, toApiError } from '../../services/api/client'
import type { Campaign, CampaignRecipient } from '../../services/api/types'
import { useAuth } from '../auth/AuthContext'
import { formatDate } from '../users/shared'
import { criteriaParts, isMoving, isPreparing, preparationLabels, preparationPercent, reasonLabel, reasonLabels, recipientStatusLabels, sendStatusLabels, statusLabels } from './campaignLabels'
import { eventLabel } from './campaignEvents'
import { openRecipientInvoice } from './openInvoice'
import '../users/users-page.css'
import './campaigns-page.css'

type Tab = 'Résumé' | 'Destinataires' | 'SMS' | 'E-mails' | 'Préparation' | 'Historique'
type Action = 'validate' | 'schedule' | 'unschedule' | 'prepare' | 'execute' | 'pause' | 'resume' | 'cancel'

export function CampaignDetailPage() {
  const { campaignId } = useParams()
  const id = campaignId!
  const query = useQuery({ queryKey: ['campaign', id], queryFn: () => campaignsApi.get(id), retry: false, refetchInterval: current => current.state.data && isMoving(current.state.data) ? 2000 : false })
  const [tab, setTab] = useState<Tab>('Résumé')
  if (query.isPending) return <Loading />
  if (query.error || !query.data) return <div className="campaigns-page"><Link className="btn btn-secondary btn-sm" to="/campagnes"><ArrowLeft size={15} aria-hidden="true" />Campagnes</Link><div style={{ height: 16 }} /><Alert tone="danger" action={<Button size="sm" variant="secondary" onClick={() => void query.refetch()}>Réessayer</Button>}>{toApiError(query.error).message}</Alert></div>
  return <Detail campaign={query.data} tab={tab} setTab={setTab} />
}

function Detail({ campaign, tab, setTab }: { campaign: Campaign; tab: Tab; setTab: (tab: Tab) => void }) {
  const { can } = useAuth()
  const [action, setAction] = useState<Action | null>(null)
  const [label, tone] = statusLabels[campaign.status]
  const preparing = isPreparing(campaign)
  const canEdit = campaign.allowed.edit && can('campaigns.update')
  const canPrepare = campaign.allowed.prepare && can('campaigns.create')
  const canValidate = campaign.allowed.validate && can('campaigns.validate')
  const canSchedule = campaign.allowed.schedule && can('campaigns.schedule')
  const canUnschedule = campaign.allowed.unschedule && can('campaigns.schedule')
  const canExecute = campaign.allowed.execute && can('campaigns.execute')
  const canPause = campaign.allowed.pause && can('campaigns.pause')
  const canResume = campaign.allowed.resume && can('campaigns.resume')
  const canCancel = campaign.allowed.cancel && can('campaigns.cancel')
  const tabs: Tab[] = ['Résumé', 'Destinataires', ...(campaign.sendSms ? ['SMS' as const] : []), ...(campaign.sendEmail ? ['E-mails' as const] : []), 'Préparation', 'Historique']
  const started = campaign.sending !== null && !['created', 'validated', 'scheduled'].includes(campaign.status) && !(campaign.status === 'cancelled' && !campaign.startedAt)
  return <div className="campaigns-page">
    <Link className="back-link" to="/campagnes"><ArrowLeft size={15} aria-hidden="true" />Campagnes</Link>
    <div className="campaign-head">
      <div>
        <div className="campaign-head-line"><span className="badge badge-gray badge-mono">{campaign.reference}</span><Badge dot tone={tone} value={label} /></div>
        <h1>{campaign.name}</h1>
        {campaign.description && <p className="muted">{campaign.description}</p>}
        <div className="campaign-meta">
          <span><CalendarClock size={14} aria-hidden="true" />Créée par <strong>{campaign.creator?.name ?? '—'}</strong> le {formatDate(campaign.createdAt, true)}</span>
          <span><FileText size={14} aria-hidden="true" />Modèle : <strong>{campaign.template?.name ?? '—'}</strong>{campaign.template && !campaign.template.isActive && <Badge tone="red" value="Inactif" />}</span>
          {campaign.validator && <span><CheckCircle2 size={14} aria-hidden="true" />Validée par <strong>{campaign.validator.name}</strong></span>}
          <span className="campaign-criteria">{criteriaParts(campaign.criteria).map(part => <span key={part} className="permission-chip">{part}</span>)}</span>
        </div>
      </div>
      <div className="campaign-actions">
        {canCancel && <Button variant="danger" onClick={() => setAction('cancel')}><XCircle size={15} aria-hidden="true" />Annuler la campagne</Button>}
        {canUnschedule && <Button variant="secondary" onClick={() => setAction('unschedule')}>Retirer la programmation</Button>}
        {canPrepare && <Button variant="secondary" onClick={() => setAction('prepare')}><RefreshCw size={15} aria-hidden="true" />Relancer la préparation</Button>}
        {canEdit && <Link className="btn btn-secondary" to={`/campagnes/${campaign.id}/modifier`}><Pencil size={15} aria-hidden="true" />Modifier</Link>}
        {canPause && <Button variant="secondary" onClick={() => setAction('pause')}><Pause size={15} aria-hidden="true" />Mettre en pause</Button>}
        {canSchedule && <Button variant={campaign.status === 'scheduled' || canValidate || canExecute ? 'secondary' : 'primary'} onClick={() => setAction('schedule')}><CalendarClock size={15} aria-hidden="true" />{campaign.status === 'scheduled' ? 'Reprogrammer' : 'Programmer'}</Button>}
        {canExecute && <Button variant={campaign.status === 'validated' ? 'primary' : 'secondary'} onClick={() => setAction('execute')}><Send size={15} aria-hidden="true" />Exécuter maintenant</Button>}
        {canResume && <Button onClick={() => setAction('resume')}><Play size={15} aria-hidden="true" />Reprendre</Button>}
        {canValidate && <Button onClick={() => setAction('validate')}><CheckCircle2 size={15} aria-hidden="true" />Valider</Button>}
      </div>
    </div>
    {campaign.status === 'scheduled' && campaign.scheduledAt && <Alert tone="info">Programmée pour le <strong>{formatDate(campaign.scheduledAt, true)}</strong>.</Alert>}
    {campaign.preparation.status === 'echec' && campaign.status === 'created' && <Alert tone="danger" action={canPrepare ? <Button size="sm" variant="secondary" onClick={() => setAction('prepare')}>Relancer</Button> : undefined}>La préparation a échoué : {campaign.preparation.message ?? 'erreur inconnue'}</Alert>}
    {preparing && <Alert tone="info">Préparation des destinataires en cours : {campaign.preparation.processed} contrat(s) traité(s) sur {campaign.preparation.total || '…'}.</Alert>}
    {started && campaign.sending && campaign.sendSms && <SendingCard campaign={campaign} channel="sms" />}
    {started && campaign.sending?.email && <SendingCard campaign={campaign} channel="email" />}
    <div className="stat-grid">
      <StatCard icon={CheckCircle2} tone="green" label="Prêts à envoyer" value={campaign.volumes.ready} hint="Impayées avec un numéro valide" />
      <StatCard icon={AlertTriangle} tone="amber" label="Anomalies" value={campaign.volumes.anomalies} hint="À corriger dans Wat.erp" />
      <StatCard icon={XCircle} tone="purple" label="Exclus" value={campaign.volumes.excluded} hint="Litige, contact refusé…" />
      <StatCard icon={Users} label="Factures retenues" value={campaign.volumes.total} hint="Impayées dans la sélection" />
    </div>
    <div className="tabs" role="tablist" aria-label="Sections de la campagne">{tabs.map(name => <button key={name} role="tab" aria-selected={tab === name} className={tab === name ? 'selected' : ''} onClick={() => setTab(name)}>{name}</button>)}</div>
    {tab === 'Résumé' && <Summary campaign={campaign} />}
    {tab === 'Destinataires' && <Recipients campaign={campaign} mode="recipients" />}
    {tab === 'SMS' && (started ? <Recipients campaign={campaign} mode="sms" /> : <Card><EmptyState icon={Send} title="Aucun envoi pour le moment" description="Les SMS apparaissent ici dès que la campagne est lancée." /></Card>)}
    {tab === 'E-mails' && (started ? <Recipients campaign={campaign} mode="email" /> : <Card><EmptyState icon={Send} title="Aucun envoi pour le moment" description="Les e-mails apparaissent ici dès que la campagne est lancée." /></Card>)}
    {tab === 'Préparation' && <Preparation campaign={campaign} canPrepare={canPrepare} onPrepare={() => setAction('prepare')} />}
    {tab === 'Historique' && <History campaign={campaign} />}
    {action && <ActionDialog action={action} campaign={campaign} onClose={() => setAction(null)} />}
  </div>
}

function SendingCard({ campaign, channel }: { campaign: Campaign; channel: 'sms' | 'email' }) {
  const mail = channel === 'email'
  const s = mail ? campaign.sending!.email! : campaign.sending!
  const done = s.accepted + s.failed + s.unknown
  const percent = s.total ? Math.round(done / s.total * 100) : 0
  return <Card>
    <div className="prep-head"><div><strong>{mail ? 'Envoi des e-mails' : 'Envoi des SMS'}</strong><p className="muted">{campaign.status === 'running' ? 'Envoi en cours.' : campaign.status === 'paused' ? `Envoi en pause : les ${mail ? 'e-mails' : 'SMS'} restants partiront à la reprise.` : campaign.finishedAt ? `Terminé le ${formatDate(campaign.finishedAt, true)}.` : ''}</p></div><Badge dot tone={statusLabels[campaign.status][1]} value={statusLabels[campaign.status][0]} /></div>
    <div className="send-bar send-bar-lg" role="img" aria-label={`${percent} % traités`}>
      <span className="is-ok" style={{ width: `${s.total ? s.accepted / s.total * 100 : 0}%` }} /><span className="is-ko" style={{ width: `${s.total ? s.failed / s.total * 100 : 0}%` }} /><span className="is-unknown" style={{ width: `${s.total ? s.unknown / s.total * 100 : 0}%` }} />
    </div>
    <div className="send-tiles">
      <div className="tile-ok"><strong>{s.accepted}</strong><span>{mail ? 'acceptés par le serveur mail' : 'acceptés par le fournisseur'}</span></div>
      <div><strong>{s.pending + s.inProgress}</strong><span>en attente</span></div>
      <div className="tile-ko"><strong>{s.failed}</strong><span>échoués</span></div>
      <div className="tile-unknown"><strong>{s.unknown}</strong><span>résultat inconnu</span></div>
      <div className="tile-total"><strong>{percent} %</strong><span>traités ({done} sur {s.total})</span></div>
    </div>
    <p className="muted">{mail ? '« Accepté » signifie que le serveur mail a pris le message en charge, pas qu’il est arrivé dans la boîte du client (vérifiez aussi les courriers indésirables).' : '« Accepté » signifie que le serveur SMS a pris le message en charge, pas que le client l’a reçu. Un résultat inconnu n’est jamais renvoyé automatiquement.'}</p>
  </Card>
}

function Summary({ campaign }: { campaign: Campaign }) {
  return <Card><dl className="summary-list">
    <div><dt>Sélection</dt><dd className="campaign-criteria">{criteriaParts(campaign.criteria).map(part => <span key={part} className="permission-chip">{part}</span>)}{campaign.criteria.communes.length > 1 && <span className="muted">({campaign.criteria.communes.join(', ')})</span>}</dd></div>
    <div><dt>Factures</dt><dd>Validées et impayées</dd></div>
    <div><dt>Canaux</dt><dd>{campaign.sendSms && campaign.sendEmail ? 'SMS + e-mail' : campaign.sendEmail ? 'E-mail seulement' : 'SMS'}</dd></div>
    {campaign.sendSms && <div><dt>Modèle SMS</dt><dd>{campaign.template ? <>{campaign.template.name}{!campaign.template.isActive && <> <Badge tone="red" value="Inactif" /></>}</> : '—'}</dd></div>}
    {campaign.sendEmail && <div><dt>Modèle e-mail</dt><dd>{campaign.emailTemplate ? <>{campaign.emailTemplate.name}{!campaign.emailTemplate.isActive && <> <Badge tone="red" value="Inactif" /></>}</> : '—'}</dd></div>}
    <div><dt>Créée</dt><dd>{campaign.creator?.name ?? '—'} · {formatDate(campaign.createdAt, true)}</dd></div>
    <div><dt>Validée</dt><dd>{campaign.validator ? `${campaign.validator.name} · ${formatDate(campaign.validatedAt, true)}` : 'Pas encore validée'}{campaign.validationDefinitive && !campaign.validator && <> <Badge tone="blue" value="Validation définitive demandée" /></>}</dd></div>
    <div><dt>Programmation</dt><dd>{campaign.scheduledAt ? formatDate(campaign.scheduledAt, true) : '—'}</dd></div>
  </dl></Card>
}

function Preparation({ campaign, canPrepare, onPrepare }: { campaign: Campaign; canPrepare: boolean; onPrepare: () => void }) {
  const [label, tone] = preparationLabels[campaign.preparation.status]
  const percent = preparationPercent(campaign)
  const breakdown = Object.entries(campaign.breakdown ?? {}).sort((a, b) => b[1] - a[1])
  return <Card>
    <div className="prep-head"><div><strong>Préparation depuis Wat.erp</strong><p className="muted">Pour chaque contrat : factures validées, solde et fiche client. La liste obtenue est ensuite figée.</p></div><Badge dot tone={tone} value={label} /></div>
    <div className="progress" role="progressbar" aria-label="Progression de la préparation" aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100}><span style={{ width: `${percent}%` }} /></div>
    <p className="muted">{campaign.preparation.processed} contrat(s) traité(s) sur {campaign.preparation.total}{campaign.preparation.at ? ` · terminée le ${formatDate(campaign.preparation.at, true)}` : ''}</p>
    {campaign.preparation.message && <Alert tone={campaign.preparation.status === 'echec' ? 'danger' : 'info'}>{campaign.preparation.message}</Alert>}
    <h3 className="form-section-title" style={{ marginTop: 20 }}>Anomalies et exclusions</h3>
    {breakdown.length ? <table className="breakdown-table"><thead><tr><th>Motif</th><th>Type</th><th className="col-num">Factures</th></tr></thead><tbody>{breakdown.map(([reason, count]) => <tr key={reason}><td>{reasonLabels[reason] ?? reason}</td><td><Badge tone={['telephone_absent', 'telephone_invalide', 'telephone_fixe', 'client_introuvable'].includes(reason) ? 'amber' : 'gray'} value={['telephone_absent', 'telephone_invalide', 'telephone_fixe', 'client_introuvable'].includes(reason) ? 'Anomalie' : 'Exclu'} /></td><td className="col-num">{count}</td></tr>)}</tbody></table>
      : <p className="muted">Aucune anomalie ni exclusion.</p>}
    {canPrepare && <div className="actions"><Button variant="secondary" onClick={onPrepare}><RefreshCw size={15} aria-hidden="true" />Relancer la préparation</Button></div>}
  </Card>
}

function Recipients({ campaign, mode }: { campaign: Campaign; mode: 'recipients' | 'sms' | 'email' }) {
  const toast = useToast()
  const [status, setStatus] = useState('')
  const [reason, setReason] = useState('')
  const [search, setSearch] = useState('')
  const [debounced, setDebounced] = useState('')
  const [page, setPage] = useState(1)
  const [exporting, setExporting] = useState(false)
  const [openingInvoice, setOpeningInvoice] = useState<string | null>(null)
  async function openInvoice(row: CampaignRecipient) {
    setOpeningInvoice(row.id)
    try { await openRecipientInvoice(campaign.id, row.id) }
    catch (error) { toast(toApiError(error).message, 'error') } finally { setOpeningInvoice(null) }
  }
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const sms = mode === 'sms'
  const mail = mode === 'email'
  const [sendStatus, setSendStatus] = useState('')
  const params = { page, status: sms || mail ? 'pret' : status || undefined, reason: reason || undefined, search: debounced || undefined, sendStatus: sms ? sendStatus || undefined : undefined, channel: mail ? 'email' as const : undefined, emailStatus: mail ? sendStatus || undefined : undefined }
  const query = useQuery({ queryKey: ['campaign', campaign.id, 'recipients', params], queryFn: () => campaignsApi.recipients(campaign.id, params), retry: false, placeholderData: previous => previous, refetchInterval: campaign.status === 'running' && (sms || mail) ? 3000 : false })
  const rows = query.data?.items ?? []
  const total = query.data?.pagination.total ?? 0
  const filtered = Boolean(status || reason || debounced || sendStatus)
  function onSearch(value: string) { setSearch(value); clearTimeout(timer.current); timer.current = setTimeout(() => { setDebounced(value); setPage(1) }, 300) }
  function reset() { setStatus(''); setSendStatus(''); setReason(''); setSearch(''); setDebounced(''); setPage(1) }
  async function exportAnomalies() {
    setExporting(true)
    try {
      const lines: CampaignRecipient[] = []
      for (let p = 1; ; p++) { const chunk = await campaignsApi.recipients(campaign.id, { page: p, limit: 100, status: 'anomalie' }); lines.push(...chunk.items); if (p >= chunk.pagination.pages) break }
      const header = ['Facture', 'Date facture', 'Montant', 'Contrat', 'Client', 'Nom', 'Motif']
      const csv = [header, ...lines.map(r => [r.invoiceNumber, r.invoiceDate, r.amount.toFixed(2), r.contractNumber, r.clientNumber, r.clientName ?? '', reasonLabel(r.reason)])].map(line => line.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(';')).join('\r\n')
      const link = document.createElement('a')
      link.href = URL.createObjectURL(new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8' }))
      link.download = `${campaign.reference}-anomalies.csv`
      link.click(); URL.revokeObjectURL(link.href)
      toast(`${lines.length} anomalie(s) exportée(s).`)
    } catch (error) { toast(toApiError(error).message, 'error') } finally { setExporting(false) }
  }
  return <Card className="card-flush">
    <CardHeader title={mail ? 'Suivi des e-mails' : sms ? 'Suivi des SMS' : 'Destinataires'} description={mail ? 'État d’envoi de chaque e-mail. Les adresses sont masquées.' : sms ? 'État d’envoi de chaque SMS. Les numéros de téléphone sont masqués.' : 'Une ligne par facture. Les numéros de téléphone sont masqués.'} action={!sms && !mail && campaign.volumes.anomalies > 0 ? <Button variant="secondary" size="sm" loading={exporting} onClick={() => void exportAnomalies()}><Download size={14} aria-hidden="true" />Exporter les anomalies (CSV)</Button> : undefined} />
    <div className="toolbar">
      <SearchInput label="Rechercher un destinataire" placeholder="Facture, contrat, client…" value={search} onChange={onSearch} />
      {sms || mail ? <select aria-label="Filtrer par état d’envoi" value={sendStatus} onChange={event => { setSendStatus(event.target.value); setPage(1) }}><option value="">Tous les états</option>{Object.entries(sendStatusLabels).map(([code, [text]]) => <option key={code} value={code}>{text}</option>)}</select>
      : <><select aria-label="Filtrer par statut" value={status} onChange={event => { setStatus(event.target.value); setPage(1) }}><option value="">Tous les statuts</option>{Object.entries(recipientStatusLabels).map(([code, [text]]) => <option key={code} value={code}>{text}</option>)}</select>
      <select aria-label="Filtrer par motif" value={reason} onChange={event => { setReason(event.target.value); setPage(1) }}><option value="">Tous les motifs</option>{Object.entries(reasonLabels).map(([code, text]) => <option key={code} value={code}>{text}</option>)}</select></>}
      {filtered && <Button variant="ghost" size="sm" onClick={reset}><FilterX size={15} aria-hidden="true" />Réinitialiser</Button>}
    </div>
    {query.error && !query.data ? <div className="users-inline-alert"><Alert tone="danger">{toApiError(query.error).message}</Alert></div> : <div className="table-wrap" aria-busy={query.isFetching}><table className="recipients-table">
      <thead><tr><th>Facture</th><th className="col-hide-md">Date</th><th className="col-num">Montant</th><th>Client</th><th className="col-hide-md">{mail ? 'E-mail' : 'Téléphone'}</th><th>{sms || mail ? 'Envoi' : 'Statut'}</th><th><span className="sr-only">Facture</span></th></tr></thead>
      {query.isPending ? <TableSkeleton columns={7} rows={6} columnClasses={[undefined, 'col-hide-md', undefined, undefined, 'col-hide-md']} /> : rows.length ? <tbody className={query.isPlaceholderData ? 'is-stale' : ''}>{rows.map(row => {
        const channelStatus = mail ? row.emailStatus : sms ? row.sendStatus : null
        const [text, tone] = channelStatus ? sendStatusLabels[channelStatus] : recipientStatusLabels[row.status]
        return <tr key={row.id}>
          <td><strong className="mono">{row.invoiceNumber}</strong><small className="users-sub">Contrat {row.contractNumber}</small></td>
          <td className="col-hide-md users-date">{new Date(`${row.invoiceDate}T00:00:00`).toLocaleDateString('fr-FR')}</td>
          <td className="col-num">{row.amount.toLocaleString('fr-FR', { style: 'currency', currency: 'MAD' })}</td>
          <td>{row.clientName ?? '—'}<small className="users-sub">N° {row.clientNumber}</small></td>
          <td className="col-hide-md mono">{mail ? row.email ?? '—' : row.phone ?? '—'}{!mail && row.email && <small className="users-sub">{row.email}{row.emailStatus && sendStatusLabels[row.emailStatus] ? ` · e-mail ${sendStatusLabels[row.emailStatus][0].toLowerCase()}` : ''}</small>}</td>
          <td><Badge tone={tone} value={text} />{mail ? row.emailError && <small className="users-sub">{row.emailError}</small> : sms ? row.sendError && <small className="users-sub">{row.sendError}</small> : row.reason && <small className="users-sub">{reasonLabel(row.reason)}</small>}{(mail ? row.emailAttempts : sms ? row.attempts : 0) > 1 && <small className="users-sub">{mail ? row.emailAttempts : row.attempts} tentatives</small>}</td>
          <td className="row-action"><Button variant="ghost" size="sm" disabled={openingInvoice === row.id} onClick={() => void openInvoice(row)}><FileText size={14} aria-hidden="true" />{openingInvoice === row.id ? 'Ouverture…' : 'Facture'}</Button></td>
        </tr>
      })}</tbody> : <tbody><tr><td colSpan={7}>{filtered ? <EmptyState icon={FilterX} title="Aucun résultat" description="Aucun destinataire ne correspond à ces critères." action={<Button size="sm" variant="secondary" onClick={reset}>Réinitialiser</Button>} />
        : <EmptyState icon={Users} title="Aucun destinataire" description={isPreparing(campaign) ? 'La préparation est en cours.' : 'Aucune facture impayée ne correspond à la sélection.'} />}</td></tr></tbody>}
    </table></div>}
    {query.data && total > 0 && <Pagination page={page} setPage={setPage} total={total} size={RECIPIENT_PAGE_SIZE} />}
  </Card>
}

function History({ campaign }: { campaign: Campaign }) {
  const query = useQuery({ queryKey: ['campaign', campaign.id, 'history'], queryFn: () => campaignsApi.history(campaign.id), retry: false })
  return <Card className="card-flush">
    <CardHeader title="Historique" description="Qui a fait quoi, et quand." />
    {query.isPending ? <Loading /> : query.error ? <div className="users-inline-alert"><Alert tone="danger">{toApiError(query.error).message}</Alert></div> : !query.data.length ? <EmptyState title="Aucun événement" /> :
      <ol className="timeline">{query.data.map(event => <li key={event.id}><span className="timeline-dot" /><div><strong>{eventLabel(event.action)}</strong><small>{event.actor ?? 'Système'} · {formatDate(event.createdAt, true)}</small></div></li>)}</ol>}
  </Card>
}

function ActionDialog({ action, campaign, onClose }: { action: Action; campaign: Campaign; onClose: () => void }) {
  const cache = useQueryClient()
  const toast = useToast()
  const [when, setWhen] = useState(() => campaign.scheduledAt ? toLocalInput(new Date(campaign.scheduledAt)) : '')
  const [fieldError, setFieldError] = useState('')
  const [openedAt] = useState(() => Date.now())
  const titles: Record<Action, string> = { execute: 'Lancer l’envoi', pause: 'Mettre l’envoi en pause', resume: 'Reprendre l’envoi', cancel: 'Annuler la campagne', validate: 'Valider la campagne', schedule: campaign.status === 'scheduled' ? 'Reprogrammer la campagne' : 'Programmer la campagne', unschedule: 'Retirer la programmation', prepare: 'Relancer la préparation' }
  const done: Record<Action, string> = { execute: 'Envoi lancé.', pause: 'Campagne mise en pause.', resume: 'Envoi repris.', cancel: 'Campagne annulée.', validate: 'Campagne validée.', schedule: 'Campagne programmée.', unschedule: 'Programmation retirée.', prepare: 'Préparation relancée.' }
  const minLocal = toLocalInput(new Date(openedAt + 5 * 60_000))
  const mutation = useMutation({
    mutationFn: () => {
      if (action === 'validate') return campaignsApi.validate(campaign.id)
      if (action === 'execute') return campaignsApi.execute(campaign.id)
      if (action === 'pause') return campaignsApi.pause(campaign.id)
      if (action === 'cancel') return campaignsApi.cancel(campaign.id)
      if (action === 'resume') return campaignsApi.resume(campaign.id)
      if (action === 'unschedule') return campaignsApi.unschedule(campaign.id)
      if (action === 'prepare') return campaignsApi.prepare(campaign.id)
      return campaignsApi.schedule(campaign.id, new Date(when).toISOString())
    },
    onSuccess: async updated => {
      cache.setQueryData(['campaign', campaign.id], updated)
      await Promise.all([cache.invalidateQueries({ queryKey: ['campaigns'] }), cache.invalidateQueries({ queryKey: ['campaign', campaign.id, 'history'] }), cache.invalidateQueries({ queryKey: ['campaign', campaign.id, 'recipients'] })])
      toast(done[action]); onClose()
    },
    onError: error => setFieldError(apiFieldErrors(error).scheduledAt ?? ''),
  })
  const invalidWhen = action === 'schedule' && (!when || new Date(when).getTime() < openedAt + 60_000)
  return <Dialog title={titles[action]} onClose={() => { if (!mutation.isPending) onClose() }}>
    <form className="form-stack" onSubmit={event => { event.preventDefault(); if (!invalidWhen) mutation.mutate() }}>
      {action === 'validate' && <>
        <p>La liste des destinataires est figée et la campagne devient disponible pour la programmation. <strong>Aucun SMS n’est envoyé</strong> à cette étape.</p>
        <dl className="summary-list compact"><div><dt>Destinataires prêts</dt><dd>{campaign.volumes.ready}</dd></div><div><dt>Anomalies / exclus</dt><dd>{campaign.volumes.anomalies} / {campaign.volumes.excluded} (non envoyés)</dd></div><div><dt>Modèle</dt><dd>{campaign.template?.name}</dd></div></dl>
        {campaign.volumes.anomalies > 0 && <Alert tone="warning">{campaign.volumes.anomalies} facture(s) en anomalie ne recevront pas de SMS. Corrigez-les dans Wat.erp puis relancez la préparation si besoin.</Alert>}
      </>}
      {action === 'schedule' && <Field label="Date et heure d’envoi" error={fieldError || (when && invalidWhen ? 'Choisissez une date future.' : '')} hint="Heure locale de votre navigateur."><input type="datetime-local" required min={minLocal} value={when} onChange={event => { setWhen(event.target.value); setFieldError('') }} /></Field>}
      {action === 'execute' && <>
        <p>L’envoi démarre immédiatement pour les <strong>{campaign.volumes.ready} destinataire(s) prêt(s)</strong>. Un SMS envoyé ne peut pas être rappelé.</p>
        {campaign.status === 'scheduled' && <Alert tone="warning">Cette campagne est programmée pour le {formatDate(campaign.scheduledAt, true)}. Elle sera lancée maintenant à la place.</Alert>}
      </>}
      {action === 'pause' && <p>Les SMS déjà envoyés ne sont pas rappelés. Les autres restent en attente jusqu’à la reprise.</p>}
      {action === 'resume' && <p>Seuls les SMS qui n’ont pas encore été traités seront envoyés. Aucun SMS déjà accepté, échoué ou au résultat inconnu n’est renvoyé.</p>}
      {action === 'cancel' && <>
        <p>La campagne passe à l’état « Annulée » : <strong>plus aucun SMS ne sera envoyé</strong> et elle ne peut pas être relancée. Elle n’est pas supprimée : ses destinataires et son historique restent consultables.</p>
        {campaign.status === 'paused' && campaign.sending && <Alert tone="warning">{campaign.sending.accepted + campaign.sending.failed + campaign.sending.unknown} SMS déjà traité(s) ne sont pas rappelés. Les {campaign.sending.pending + campaign.sending.inProgress} restants ne partiront pas.</Alert>}
        {campaign.status === 'scheduled' && <Alert tone="info">La programmation sera retirée.</Alert>}
      </>}
      {action === 'unschedule' && <p>La campagne repasse à l’état « Validée ». Elle ne sera plus lancée automatiquement.</p>}
      {action === 'prepare' && <p>La liste des destinataires est reconstruite à partir de Wat.erp. Les lignes actuelles sont remplacées.</p>}
      {mutation.error && !fieldError && <Alert tone="danger">{toApiError(mutation.error).message}</Alert>}
      <div className="actions"><Button type="button" variant="secondary" disabled={mutation.isPending} onClick={onClose}>Retour</Button><Button type="submit" variant={action === 'cancel' ? 'danger' : 'primary'} loading={mutation.isPending} disabled={invalidWhen}>{action === 'execute' ? 'Lancer l’envoi' : action === 'cancel' ? 'Annuler la campagne' : 'Confirmer'}</Button></div>
    </form>
  </Dialog>
}

const toLocalInput = (date: Date) => new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 16)
