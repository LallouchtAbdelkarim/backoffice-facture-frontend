import { useMemo, useState, type FormEvent } from 'react'
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ArrowLeft, ArrowRight, Check, Eye } from 'lucide-react'
import { Alert, Badge, Button, Card, Dialog, EmptyState, Field, Loading, PageHeading, useToast } from '../../components/ui'
import { campaignsApi } from '../../services/api/campaigns'
import { apiFieldErrors, toApiError } from '../../services/api/client'
import { templatesApi } from '../../services/api/templates'
import type { Campaign, CampaignInput } from '../../services/api/types'
import { useAuth } from '../auth/AuthContext'
import { EmailPreview } from '../templates/EmailPreview'
import { Toggle } from '../settings/SettingsParts'
import { renderPreview, smsStats } from '../templates/templateText'
import { AGENCIES, agencyName } from './agencies'
import { criteriaParts } from './campaignLabels'
import '../templates/templates-page.css'
import './campaigns-page.css'

const STEPS = ['Informations', 'Sélection', 'Message', 'Récapitulatif'] as const

type Draft = { name: string; description: string; dateFrom: string; dateTo: string; batch: string; communes: string[]; templateId: string; validationDefinitive: boolean; sendSms: boolean; sendEmail: boolean; emailTemplateId: string }
const empty: Draft = { name: '', description: '', dateFrom: '', dateTo: '', batch: '', communes: [], templateId: '', validationDefinitive: false, sendSms: true, sendEmail: false, emailTemplateId: '' }
const fromCampaign = (c: Campaign): Draft => ({ name: c.name, description: c.description ?? '', dateFrom: c.criteria.dateFrom ?? '', dateTo: c.criteria.dateTo ?? '', batch: c.criteria.batch ?? '', communes: c.criteria.communes, templateId: c.template?.id ?? '', validationDefinitive: c.validationDefinitive, sendSms: c.sendSms, sendEmail: c.sendEmail, emailTemplateId: c.emailTemplate?.id ?? '' })

/** Which step shows which API field error. */
const stepOfField = (field: string) => field.startsWith('criteria') ? 1 : ['templateId', 'emailTemplateId', 'sendSms'].includes(field) ? 2 : 0

export function CampaignFormPage() {
  const { campaignId } = useParams()
  const { can } = useAuth()
  const existing = useQuery({ queryKey: ['campaign', campaignId], queryFn: () => campaignsApi.get(campaignId!), enabled: Boolean(campaignId), retry: false })
  if (campaignId && existing.isPending) return <Loading />
  if (campaignId && existing.error) return <Alert tone="danger">{toApiError(existing.error).message}</Alert>
  if (campaignId && existing.data && !existing.data.allowed.edit) return <Navigate to={`/campagnes/${campaignId}`} replace />
  if (!can(campaignId ? 'campaigns.update' : 'campaigns.create')) return <Navigate to="/acces-refuse" replace />
  return <CampaignForm campaign={existing.data} />
}

function CampaignForm({ campaign }: { campaign?: Campaign }) {
  const { can } = useAuth()
  const navigate = useNavigate()
  const cache = useQueryClient()
  const toast = useToast()
  const [step, setStep] = useState(0)
  const [previewOf, setPreviewOf] = useState<'sms' | 'email' | null>(null)
  const [draft, setDraft] = useState<Draft>(() => campaign ? fromCampaign(campaign) : empty)
  const [serverErrors, setServerErrors] = useState<Record<string, string>>({})
  const templates = useQuery({ queryKey: ['templates', 'sms', 'campaign-choices'], queryFn: () => templatesApi.list('sms', { usage: 'notification_facture', isActive: 'true' }), retry: false, enabled: draft.sendSms })
  const emailTemplates = useQuery({ queryKey: ['templates', 'email', 'campaign-choices'], queryFn: () => templatesApi.list('email', { usage: 'notification_facture', isActive: 'true' }), retry: false, enabled: draft.sendEmail })
  const emailVariables = useQuery({ queryKey: ['templates', 'email', 'variables'], queryFn: () => templatesApi.variables('email'), retry: false, staleTime: 300_000, enabled: draft.sendEmail })
  const variables = useQuery({ queryKey: ['templates', 'sms', 'variables'], queryFn: () => templatesApi.variables('sms'), retry: false, staleTime: 300_000 })
  const set = <K extends keyof Draft>(key: K, value: Draft[K]) => { setDraft(current => ({ ...current, [key]: value })); setServerErrors({}) }
  const template = draft.sendSms ? templates.data?.find(item => item.id === draft.templateId) ?? null : null
  const examples = useMemo(() => variables.data?.find(item => item.code === 'notification_facture')?.variables ?? [], [variables.data])
  const emailTemplate = draft.sendEmail ? emailTemplates.data?.find(item => item.id === draft.emailTemplateId) ?? null : null
  const emailExamples = useMemo(() => emailVariables.data?.find(item => item.code === 'notification_facture')?.variables ?? [], [emailVariables.data])
  const channelLabel = draft.sendSms && draft.sendEmail ? 'SMS + e-mail' : draft.sendEmail ? 'E-mail seulement' : 'SMS'
  const hasDates = Boolean(draft.dateFrom && draft.dateTo)
  const errors = {
    name: draft.name.trim() ? '' : 'Le nom est obligatoire.',
    selection: (draft.dateFrom || draft.dateTo) && !hasDates ? 'Indiquez les deux dates de la période.' : draft.dateFrom && draft.dateTo && draft.dateFrom > draft.dateTo ? 'La date de début doit précéder la date de fin.' : !hasDates && !draft.batch.trim() ? 'Indiquez une période de dates ou un lot de facturation.' : '',
    channels: draft.sendSms || draft.sendEmail ? '' : 'Choisissez au moins un canal : SMS ou e-mail.',
    sms: draft.sendSms && !draft.templateId ? 'Choisissez un modèle SMS.' : '',
    email: draft.sendEmail && !draft.emailTemplateId ? 'Choisissez un modèle e-mail.' : '',
  }
  const selection = criteriaParts({ dateFrom: hasDates ? draft.dateFrom : null, dateTo: hasDates ? draft.dateTo : null, batch: draft.batch.trim() || null, communes: draft.communes.map(agencyName) })
  const stepError = [errors.name, errors.selection, errors.channels || errors.sms || errors.email, ''][step]
  const [showErrors, setShowErrors] = useState(false)

  const save = useMutation({
    mutationFn: () => {
      const input: CampaignInput = { name: draft.name.trim(), description: draft.description.trim() || null, templateId: draft.sendSms ? draft.templateId || null : null, validationDefinitive: draft.validationDefinitive, sendSms: draft.sendSms, sendEmail: draft.sendEmail, emailTemplateId: draft.sendEmail ? draft.emailTemplateId || null : null, criteria: { dateFrom: hasDates ? draft.dateFrom : null, dateTo: hasDates ? draft.dateTo : null, batch: draft.batch.trim() || null, communes: draft.communes } }
      return campaign ? campaignsApi.update(campaign.id, input) : campaignsApi.create(input)
    },
    onSuccess: async saved => {
      await cache.invalidateQueries({ queryKey: ['campaigns'] })
      cache.setQueryData(['campaign', saved.id], saved)
      toast(campaign ? 'Campagne modifiée. La préparation redémarre.' : 'Campagne créée. La préparation des destinataires démarre.')
      navigate(`/campagnes/${saved.id}`)
    },
    onError: error => {
      const fields = apiFieldErrors(error)
      setServerErrors(fields)
      const first = Object.keys(fields)[0]
      if (first) setStep(stepOfField(first))
    },
  })

  function toggleAgency(code: string) {
    set('communes', draft.communes.includes(code) ? draft.communes.filter(item => item !== code) : [...draft.communes, code])
  }
  function next() { setShowErrors(true); if (stepError) return; setShowErrors(false); setStep(step + 1) }
  function submit(event: FormEvent) { event.preventDefault(); if (step < STEPS.length - 1) { next(); return } if (errors.name || errors.selection || errors.channels || errors.sms || errors.email) { setShowErrors(true); return } save.mutate() }
  const shown = (message: string, field?: string) => (showErrors ? message : '') || (field ? serverErrors[field] ?? '' : '')

  return <div className="campaign-form-page">
    <PageHeading title={campaign ? 'Modifier la campagne' : 'Nouvelle campagne'} subtitle={campaign ? `${campaign.reference} · la préparation des destinataires redémarre après modification.` : 'Choisissez les factures impayées à notifier et le message à envoyer.'} action={<Link className="btn btn-secondary" to={campaign ? `/campagnes/${campaign.id}` : '/campagnes'}><ArrowLeft size={16} aria-hidden="true" />Annuler</Link>} />
    <ol className="stepper" aria-label="Étapes">{STEPS.map((label, index) => <li key={label} className={`${index === step ? 'is-current' : ''} ${index < step ? 'is-done' : ''}`} aria-current={index === step ? 'step' : undefined}>
      <button type="button" disabled={index > step} onClick={() => setStep(index)}><span className="stepper-dot">{index < step ? <Check size={13} aria-hidden="true" /> : index + 1}</span><span>{label}</span></button></li>)}</ol>
    <div className="campaign-form-layout">
    <Card>
      <form className="form-stack campaign-form" onSubmit={submit} noValidate>
        {step === 0 && <div className="form-section">
          <h2 className="form-section-title">Informations</h2>
          <Field label="Nom de la campagne" error={shown(errors.name, 'name')}><input autoFocus maxLength={150} value={draft.name} onChange={event => set('name', event.target.value)} placeholder="Factures impayées de décembre" /></Field>
          <Field label="Description (facultatif)" error={serverErrors.description}><textarea rows={3} maxLength={2000} value={draft.description} onChange={event => set('description', event.target.value)} placeholder="Objectif, consignes internes…" /></Field>
        </div>}
        {step === 1 && <div className="form-section">
          <h2 className="form-section-title">Sélection des factures</h2>
          <p className="muted">Seules les factures <strong>validées et impayées</strong> sont retenues. Indiquez une période de dates, un lot de facturation, ou les deux.</p>
          <div className="form-grid">
            <Field label="Facturée à partir du" error={serverErrors['criteria.dateFrom']}><input type="date" value={draft.dateFrom} max={draft.dateTo || undefined} onChange={event => set('dateFrom', event.target.value)} /></Field>
            <Field label="Facturée jusqu’au" error={serverErrors['criteria.dateTo']}><input type="date" value={draft.dateTo} min={draft.dateFrom || undefined} onChange={event => set('dateTo', event.target.value)} /></Field>
            <Field label="Lot de facturation (facultatif)" hint="Tel qu’il apparaît dans Wat.erp, par exemple LOT-2026-12." error={serverErrors['criteria.batch']}><input maxLength={40} value={draft.batch} onChange={event => set('batch', event.target.value)} /></Field>
            <div className="field field-wide">
              <span className="field-label">Agences de service (facultatif)</span>
              <div className="agency-picker">
                <label className="agency-all"><input type="checkbox" checked={draft.communes.length === AGENCIES.length} ref={box => { if (box) box.indeterminate = draft.communes.length > 0 && draft.communes.length < AGENCIES.length }} onChange={event => set('communes', event.target.checked ? AGENCIES.map(agency => agency.code) : [])} />Toutes les agences</label>
                {AGENCIES.map(agency => { const on = draft.communes.includes(agency.code); return <label key={agency.code} className={on ? 'is-on' : ''}><input type="checkbox" checked={on} onChange={() => toggleAgency(agency.code)} />{agency.name}</label> })}
              </div>
              <span className="field-hint">Aucune agence cochée = toutes les agences (préparation plus longue).</span>
              {serverErrors['criteria.communes'] && <small role="alert">{serverErrors['criteria.communes']}</small>}
            </div>
          </div>
          {(shown(errors.selection) || serverErrors['criteria.dateFrom']) && <Alert tone="danger">{shown(errors.selection) || serverErrors['criteria.dateFrom']}</Alert>}
        </div>}
        {step === 2 && <div className="form-section">
          <h2 className="form-section-title">Message</h2>
          <p className="muted">Choisissez le ou les canaux. Vous pouvez envoyer seulement des SMS, seulement des e-mails, ou les deux.</p>
          <section className={`channel-card${draft.sendSms ? ' is-on' : ''}`}>
            <Toggle checked={draft.sendSms} onChange={value => set('sendSms', value)} label="Envoyer par SMS" description="Un SMS est envoyé aux clients qui ont un numéro mobile valide." />
            {draft.sendSms && (templates.isPending ? <Loading /> : templates.error ? <Alert tone="danger" action={<Button size="sm" variant="secondary" onClick={() => void templates.refetch()}>Réessayer</Button>}>{toApiError(templates.error).message}</Alert>
              : !templates.data?.length ? <EmptyState title="Aucun modèle SMS disponible" description="Créez et activez un modèle SMS de type « Notification de facture »." action={can('sms_templates.manage') ? <Link className="btn btn-secondary btn-sm" to="/modeles/sms">Aller aux modèles SMS</Link> : undefined} />
              : <>
                <Field label="Modèle SMS" error={shown(errors.sms, 'templateId')}><select value={draft.templateId} onChange={event => set('templateId', event.target.value)}><option value="">Choisir un modèle SMS</option>{templates.data.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}</select></Field>
                {template && <MessagePreview body={template.body} examples={examples} />}
              </>)}
          </section>
          <section className={`channel-card${draft.sendEmail ? ' is-on' : ''}`}>
            <Toggle checked={draft.sendEmail} onChange={value => set('sendEmail', value)} label="Envoyer par e-mail" description="Un e-mail est envoyé aux clients qui ont une adresse e-mail valide." />
            {draft.sendEmail && (emailTemplates.isPending ? <Loading /> : !emailTemplates.data?.length ? <Alert tone="danger">Aucun modèle e-mail actif de type « Notification de facture ».{can('email_templates.read') ? <> <Link to="/modeles/email">Aller aux modèles e-mail</Link></> : null}</Alert>
              : <>
                <Field label="Modèle e-mail" error={shown(errors.email, 'emailTemplateId')}><select value={draft.emailTemplateId} onChange={event => set('emailTemplateId', event.target.value)}><option value="">Choisir un modèle e-mail</option>{emailTemplates.data.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}</select></Field>
                {emailTemplate && <EmailBox subject={emailTemplate.subject ?? ''} body={emailTemplate.body} examples={emailExamples} />}
              </>)}
          </section>
          {shown(errors.channels, 'sendSms') && <Alert tone="danger">{shown(errors.channels, 'sendSms')}</Alert>}
          {draft.sendSms && draft.sendEmail && <p className="muted">Un client sans numéro valide mais avec une adresse e-mail reçoit seulement l’e-mail.</p>}
        </div>}
        {step === 3 && <div className="form-section">
          <h2 className="form-section-title">Récapitulatif</h2>
          <dl className="summary-list">
            <div><dt>Nom</dt><dd>{draft.name}</dd></div>
            {draft.description && <div><dt>Description</dt><dd>{draft.description}</dd></div>}
            <div><dt>Sélection</dt><dd className="campaign-criteria">{criteriaParts({ dateFrom: hasDates ? draft.dateFrom : null, dateTo: hasDates ? draft.dateTo : null, batch: draft.batch.trim() || null, communes: draft.communes.map(agencyName) }).map(part => <span key={part} className="permission-chip">{part}</span>)}</dd></div>
            <div><dt>Factures</dt><dd>Validées et impayées</dd></div>
            {draft.sendSms && <div><dt>Modèle SMS</dt><dd>{template?.name ?? '—'}</dd></div>}
            {draft.sendEmail && <div><dt>Modèle e-mail</dt><dd>{emailTemplate?.name ?? '—'}</dd></div>}
            <div><dt>Canaux</dt><dd>{channelLabel}</dd></div>
          </dl>
          {can('campaigns.validate') && <Toggle checked={draft.validationDefinitive} onChange={value => set('validationDefinitive', value)} label="Validation définitive" description="La campagne est validée automatiquement dès que la préparation réussit, s’il y a au moins un destinataire prêt." />}
          {(template || emailTemplate) && <div className="recap-previews">
            {template && <Button type="button" variant="secondary" size="sm" onClick={() => setPreviewOf('sms')}><Eye size={15} aria-hidden="true" />Aperçu du SMS</Button>}
            {emailTemplate && <Button type="button" variant="secondary" size="sm" onClick={() => setPreviewOf('email')}><Eye size={15} aria-hidden="true" />Aperçu de l’e-mail</Button>}
          </div>}
          <Alert tone="info">Après l’enregistrement, la liste des destinataires est préparée à partir de Wat.erp. Aucun SMS n’est envoyé à cette étape.</Alert>
        </div>}
        {save.error && !Object.keys(serverErrors).length && <Alert tone="danger">{toApiError(save.error).message}</Alert>}
        {Object.keys(serverErrors).length > 0 && <Alert tone="danger">Certains champs sont invalides : {Object.values(serverErrors).join(' ')}</Alert>}
        <div className="actions campaign-form-actions">
          {step > 0 && <Button type="button" variant="secondary" onClick={() => { setShowErrors(false); setStep(step - 1) }}><ArrowLeft size={16} aria-hidden="true" />Précédent</Button>}
          <span className="toolbar-spacer" />
          {step < STEPS.length - 1 ? <Button type="submit">Suivant<ArrowRight size={16} aria-hidden="true" /></Button> : <Button type="submit" loading={save.isPending}>{campaign ? 'Enregistrer les modifications' : 'Créer la campagne'}</Button>}
        </div>
      </form>
    </Card>
    <aside className="campaign-aside" aria-label="Résumé de la campagne">
      <Card>
        <h2 className="form-section-title">Votre campagne</h2>
        <dl className="summary-list">
          <div><dt>Nom</dt><dd>{draft.name.trim() || <span className="muted">À renseigner</span>}</dd></div>
          <div><dt>Sélection</dt><dd className="campaign-criteria">{selection.length ? selection.map(part => <span key={part} className="permission-chip">{part}</span>) : <span className="muted">À définir</span>}</dd></div>
          <div><dt>Factures</dt><dd>Validées et impayées</dd></div>
          {draft.sendSms && <div><dt>Modèle SMS</dt><dd>{template?.name ?? <span className="muted">À choisir</span>}</dd></div>}
          {draft.sendEmail && <div><dt>Modèle e-mail</dt><dd>{emailTemplate?.name ?? <span className="muted">À choisir</span>}</dd></div>}
          <div><dt>Canaux</dt><dd>{channelLabel}</dd></div>
        </dl>
      </Card>
    </aside>
    </div>
    {previewOf === 'sms' && template && <Dialog size="lg" title="Aperçu du SMS" description={template.name} onClose={() => setPreviewOf(null)}><MessagePreview body={template.body} examples={examples} /></Dialog>}
    {previewOf === 'email' && emailTemplate && <Dialog size="lg" title="Aperçu de l’e-mail" description={emailTemplate.name} onClose={() => setPreviewOf(null)}><EmailBox subject={emailTemplate.subject ?? ''} body={emailTemplate.body} examples={emailExamples} /></Dialog>}
  </div>
}

function EmailBox({ subject, body, examples }: { subject: string; body: string; examples: { name: string; label: string; example: string }[] }) {
  return <div className="campaign-preview"><div className="template-preview-head"><strong>Aperçu e-mail</strong><span>Avec des données d’exemple</span></div><EmailPreview subject={subject} body={body} variables={examples} /></div>
}

function MessagePreview({ body, examples }: { body: string; examples: { name: string; label: string; example: string }[] }) {
  const text = renderPreview(body, examples)
  const stats = smsStats(text)
  return <div className="campaign-preview"><div className="template-preview-head"><strong>Aperçu SMS</strong><span>Avec des données d’exemple</span></div>
    <div className="phone"><div className="sms-bubble">{text}</div></div>
    <div className="campaign-preview-stats"><Badge tone="gray" value={`${stats.units} caractères`} /><Badge tone={stats.segments > 1 ? 'amber' : 'gray'} value={`${stats.segments} SMS`} /><Badge tone="gray" value={stats.encoding} /></div></div>
}
