import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { Alert, Badge, Button, Loading } from '../../components/ui'
import { ArrowUpRight, CalendarDays, Check, ChevronRight, CircleAlert, Clock3, Megaphone, MessageSquareText, Mail } from 'lucide-react'
import { dashboardApi } from '../../services/api/dashboard'
import { toApiError } from '../../services/api/client'
import type { Dashboard } from '../../services/api/types'
import { statusLabels } from '../campaigns/campaignLabels'
import './dashboard.css'

function TrendChart({ trend, noun = 'SMS' }: { trend: Dashboard['trend']; noun?: string }) {
  const days = trend.map(day => ({ ...day, label: new Date(day.date + 'T12:00:00').toLocaleDateString('fr-FR', { day: '2-digit', month: 'short' }) }))
  const maximum = Math.max(1, ...days.map(day => day.accepted + day.failed + day.pending))
  const bar = (value: number) => `${value ? Math.max(8, value / maximum * 100) : 0}%`
  return <div className="trend-chart" role="img" aria-label={`${noun} par jour sur sept jours. ${days.map(day => `${day.label}: ${day.accepted} acceptés, ${day.failed} échoués ou inconnus, ${day.pending} en cours`).join('; ')}`}>
    <div className="trend-grid"><span>{maximum}</span><span>{Math.round(maximum / 2)}</span><span>0</span></div>
    <div className="trend-days">{days.map(day => <div className="trend-day" key={day.date}>
      <div className="trend-bars">
        <span className="trend-bar trend-delivered" style={{ height: bar(day.accepted) }} title={`${day.accepted} acceptés`} />
        <span className="trend-bar trend-accepted" style={{ height: bar(day.pending) }} title={`${day.pending} en cours`} />
        <span className="trend-bar trend-other" style={{ height: bar(day.failed) }} title={`${day.failed} échoués ou inconnus`} />
      </div><small>{day.label}</small>
    </div>)}</div>
  </div>
}

export function DashboardPage() {
  const query = useQuery({ queryKey: ['dashboard'], queryFn: dashboardApi.get, retry: false, refetchInterval: 15_000 })
  if (query.isPending) return <Loading />
  if (query.error || !query.data) return <Alert tone="danger" action={<Button size="sm" variant="secondary" onClick={() => void query.refetch()}>Réessayer</Button>}>{toApiError(query.error).message}</Alert>
  const { campaigns, sms, trend, email, emailTrend } = query.data
  const stats = [
    { title: 'Campagnes actives', value: campaigns.active, note: `${campaigns.total} au total`, icon: Megaphone, tone: 'blue' },
    { title: 'SMS suivis', value: sms.total, note: 'Tous statuts confondus', icon: MessageSquareText, tone: 'green' },
    { title: 'SMS acceptés', value: sms.counts.accepte, note: `${sms.acceptanceRate}% des SMS suivis`, icon: Check, tone: 'orange' },
    { title: 'E-mails suivis', value: email.total, note: `${email.counts.accepte} acceptés (${email.acceptanceRate}%)`, icon: Mail, tone: 'blue' },
    { title: 'E-mails à vérifier', value: email.attention, note: 'Échoués ou résultat inconnu', icon: CircleAlert, tone: 'orange' },
  ]
  return <div className="dashboard-page">
    <div className="dashboard-main">
      <div className="dashboard-heading"><div><span className="dashboard-kicker">TABLEAU DE BORD</span><h1>Vue d’ensemble</h1><p>Campagnes de facturation et diffusion SMS</p></div><span className="dashboard-date"><CalendarDays size={16} /> {new Date(query.data.generatedAt).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })}</span></div>
      <div className="dashboard-stats">{stats.map(stat => { const Icon = stat.icon; return <article className={`dashboard-stat dashboard-stat-${stat.tone}`} key={stat.title}><div className="dashboard-stat-icon"><Icon size={21} strokeWidth={1.8} /></div><span>{stat.title}</span><strong>{stat.value}</strong><small>{stat.note}</small><div className="dashboard-stat-line" /></article> })}</div>
      <section className="dashboard-panel dashboard-trend"><div className="dashboard-panel-heading"><div><span className="dashboard-section-kicker">ACTIVITÉ</span><h2>Envoi des SMS</h2><p>Dernier essai de chaque SMS, par jour, sur les 7 derniers jours</p></div><span className="dashboard-period">7 derniers jours</span></div><TrendChart trend={trend} /><div className="dashboard-legend"><span><i className="legend-delivered" />Acceptés</span><span><i className="legend-accepted" />En attente ou en cours</span><span><i className="legend-other" />Échoués ou inconnus</span></div></section>
      {email.total > 0 && <section className="dashboard-panel dashboard-trend"><div className="dashboard-panel-heading"><div><span className="dashboard-section-kicker">ACTIVITÉ</span><h2>Envoi des e-mails</h2><p>Dernier essai de chaque e-mail, par jour, sur les 7 derniers jours</p></div><Link to="/emails" className="dashboard-see-all">Suivi e-mails <ArrowUpRight size={16} /></Link></div><TrendChart trend={emailTrend} noun="E-mails" /><div className="dashboard-legend"><span><i className="legend-delivered" />Acceptés</span><span><i className="legend-accepted" />En attente ou en cours</span><span><i className="legend-other" />Échoués ou inconnus</span></div></section>}
      <section className="dashboard-panel dashboard-campaigns"><div className="dashboard-panel-heading"><div><span className="dashboard-section-kicker">SUIVI</span><h2>Campagnes récentes</h2></div><Link to="/campagnes" className="dashboard-see-all">Toutes les campagnes <ArrowUpRight size={16} /></Link></div><div className="dashboard-campaign-list">{campaigns.recent.length ? campaigns.recent.map(item => { const [label, tone] = statusLabels[item.status] ?? [item.status, 'gray' as const]; return <Link to={`/campagnes/${item.id}`} className="dashboard-campaign" key={item.id}><span className="campaign-list-icon"><Megaphone size={17} /></span><span className="campaign-list-name"><strong>{item.name}</strong><small>{item.reference}</small></span><Badge tone={tone} value={label} /><ChevronRight size={17} className="campaign-chevron" /></Link> }) : <p className="aside-empty">Aucune campagne pour le moment.</p>}</div></section>
    </div>
    <aside className="dashboard-aside" aria-label="Indicateurs et prochaines actions"><div className="aside-top"><span className="aside-eyebrow">SUIVI EN TEMPS RÉEL</span><h2>Vue opérationnelle</h2><p>Les indicateurs clés de l’envoi de vos factures.</p></div><div className="aside-delivery"><div className="aside-delivery-head"><span>Taux d’acceptation</span><ArrowUpRight size={19} /></div><strong>{sms.acceptanceRate}<small>%</small></strong><div className="aside-progress" role="progressbar" aria-label="Taux d’acceptation des SMS" aria-valuenow={sms.acceptanceRate} aria-valuemin={0} aria-valuemax={100}><span style={{ width: `${sms.acceptanceRate}%` }} /></div><small>{sms.counts.accepte} acceptés sur {sms.total} SMS suivis. Une acceptation n’est pas une livraison.</small></div><div className="aside-metrics"><div><span className="aside-metric-icon icon-green"><Check size={18} /></span><span><small>En attente ou en cours</small><strong>{sms.counts.en_attente + sms.counts.en_cours}</strong></span></div><div><span className="aside-metric-icon icon-orange"><CircleAlert size={18} /></span><span><small>À surveiller</small><strong>{sms.attention}</strong></span></div></div><div className="aside-divider" /><div className="aside-section-title"><Clock3 size={18} /><h3>Programmation</h3></div>{campaigns.scheduled.length ? campaigns.scheduled.map(item => <Link className="aside-schedule" to={`/campagnes/${item.id}`} key={item.id}><span><small>PROCHAINE CAMPAGNE</small><strong>{item.name}</strong><em>{item.scheduledAt && new Date(item.scheduledAt).toLocaleString('fr-FR')}</em></span><ArrowUpRight size={18} /></Link>) : <p className="aside-empty">Aucune campagne programmée.</p>}<div className="aside-divider" /><div className="aside-section-title"><CircleAlert size={18} /><h3>Points d’attention</h3></div><p className="aside-help">{sms.attention ? `${sms.attention} SMS en échec ou au résultat incertain demandent une vérification.` : 'Aucun SMS en échec ou au résultat incertain.'}</p><Link to="/sms" className="aside-link">Consulter le suivi SMS <ArrowUpRight size={16} /></Link></aside>
  </div>
}
