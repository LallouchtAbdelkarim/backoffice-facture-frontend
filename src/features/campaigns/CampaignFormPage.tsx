import { useMemo, useState, type FormEvent, type KeyboardEvent } from 'react'
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ArrowLeft, ArrowRight, Check, X } from 'lucide-react'
import { Alert, Badge, Button, Card, EmptyState, Field, Loading, PageHeading, useToast } from '../../components/ui'
import { campaignsApi } from '../../services/api/campaigns'
import { apiFieldErrors, toApiError } from '../../services/api/client'
import { templatesApi } from '../../services/api/templates'
import type { Campaign, CampaignInput } from '../../services/api/types'
import { useAuth } from '../auth/AuthContext'
import { Toggle } from '../settings/SettingsParts'
import { renderPreview, smsStats } from '../templates/templateText'
import { criteriaParts } from './campaignLabels'
import '../templates/templates-page.css'
import './campaigns-page.css'

const STEPS = ['Informations', 'Sélection', 'Message', 'Récapitulatif'] as const
const COMMUNE = /^[A-Za-z0-9-]{1,20}$/

type Draft = { name: string; description: string; dateFrom: string; dateTo: string; batch: string; communes: string[]; templateId: string; validationDefinitive: boolean }
const empty: Draft = { name: '', description: '', dateFrom: '', dateTo: '', batch: '', communes: [], templateId: '', validationDefinitive: false }
const fromCampaign = (c: Campaign): Draft => ({ name: c.name, description: c.description ?? '', dateFrom: c.criteria.dateFrom ?? '', dateTo: c.criteria.dateTo ?? '', batch: c.criteria.batch ?? '', communes: c.criteria.communes, templateId: c.template?.id ?? '', validationDefinitive: c.validationDefinitive })

/** Which step shows which API field error. */
const stepOfField = (field: string) => field.startsWith('criteria') ? 1 : field === 'templateId' ? 2 : 0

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
  const [draft, setDraft] = useState<Draft>(() => campaign ? fromCampaign(campaign) : empty)
  const [communeInput, setCommuneInput] = useState('')
  const [communeError, setCommuneError] = useState('')
  const [serverErrors, setServerErrors] = useState<Record<string, string>>({})
  const templates = useQuery({ queryKey: ['templates', 'sms', 'campaign-choices'], queryFn: () => templatesApi.list('sms', { usage: 'notification_facture', isActive: 'true' }), retry: false })
  const variables = useQuery({ queryKey: ['templates', 'sms', 'variables'], queryFn: () => templatesApi.variables('sms'), retry: false, staleTime: 300_000 })
  const set = <K extends keyof Draft>(key: K, value: Draft[K]) => { setDraft(current => ({ ...current, [key]: value })); setServerErrors({}) }
  const template = templates.data?.find(item => item.id === draft.templateId) ?? null
  const examples = useMemo(() => variables.data?.find(item => item.code === 'notification_facture')?.variables ?? [], [variables.data])
  const hasDates = Boolean(draft.dateFrom && draft.dateTo)
  const errors = {
    name: draft.name.trim() ? '' : 'Le nom est obligatoire.',
    selection: (draft.dateFrom || draft.dateTo) && !hasDates ? 'Indiquez les deux dates de la période.' : draft.dateFrom && draft.dateTo && draft.dateFrom > draft.dateTo ? 'La date de début doit précéder la date de fin.' : !hasDates && !draft.batch.trim() ? 'Indiquez une période de dates ou un lot de facturation.' : '',
    template: draft.templateId ? '' : 'Choisissez un modèle de message.',
  }
  const stepError = [errors.name, errors.selection, errors.template, ''][step]
  const [showErrors, setShowErrors] = useState(false)

  const save = useMutation({
    mutationFn: () => {
      const input: CampaignInput = { name: draft.name.trim(), description: draft.description.trim() || null, templateId: draft.templateId, validationDefinitive: draft.validationDefinitive, criteria: { dateFrom: hasDates ? draft.dateFrom : null, dateTo: hasDates ? draft.dateTo : null, batch: draft.batch.trim() || null, communes: draft.communes } }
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

  function addCommunes(raw: string) {
    const codes = raw.split(/[\s,;]+/).map(code => code.trim().toUpperCase()).filter(Boolean)
    const bad = codes.find(code => !COMMUNE.test(code))
    if (bad) { setCommuneError(`Code invalide : ${bad}`); return }
    setCommuneError('')
    set('communes', [...new Set([...draft.communes, ...codes])].slice(0, 50))
    setCommuneInput('')
  }
  function communeKey(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'Enter' || event.key === ',') { event.preventDefault(); addCommunes(communeInput) }
    if (event.key === 'Backspace' && !communeInput && draft.communes.length) set('communes', draft.communes.slice(0, -1))
  }
  function next() { setShowErrors(true); if (stepError) return; setShowErrors(false); setStep(step + 1) }
  function submit(event: FormEvent) { event.preventDefault(); if (step < STEPS.length - 1) { next(); return } if (errors.name || errors.selection || errors.template) { setShowErrors(true); return } save.mutate() }
  const shown = (message: string, field?: string) => (showErrors ? message : '') || (field ? serverErrors[field] ?? '' : '')

  return <div className="campaign-form-page">
    <PageHeading title={campaign ? 'Modifier la campagne' : 'Nouvelle campagne'} subtitle={campaign ? `${campaign.reference} · la préparation des destinataires redémarre après modification.` : 'Choisissez les factures impayées à notifier et le message à envoyer.'} action={<Link className="btn btn-secondary" to={campaign ? `/campagnes/${campaign.id}` : '/campagnes'}><ArrowLeft size={16} aria-hidden="true" />Annuler</Link>} />
    <ol className="stepper" aria-label="Étapes">{STEPS.map((label, index) => <li key={label} className={`${index === step ? 'is-current' : ''} ${index < step ? 'is-done' : ''}`} aria-current={index === step ? 'step' : undefined}>
      <button type="button" disabled={index > step} onClick={() => setStep(index)}><span className="stepper-dot">{index < step ? <Check size={13} aria-hidden="true" /> : index + 1}</span><span>{label}</span></button></li>)}</ol>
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
            <div className="field">
              <label htmlFor="communes">Communes (facultatif)</label>
              <div className="chip-input" onClick={() => document.getElementById('communes')?.focus()}>
                {draft.communes.map(code => <span key={code} className="chip">{code}<button type="button" aria-label={`Retirer ${code}`} onClick={() => set('communes', draft.communes.filter(item => item !== code))}><X size={12} aria-hidden="true" /></button></span>)}
                <input id="communes" value={communeInput} onChange={event => setCommuneInput(event.target.value)} onKeyDown={communeKey} onBlur={() => communeInput && addCommunes(communeInput)} placeholder={draft.communes.length ? '' : 'Code commune puis Entrée'} aria-describedby="communes-hint" />
              </div>
              <span className="field-hint" id="communes-hint">Codes INSEE des communes. Vide = toutes les communes (la préparation sera plus longue).</span>
              {(communeError || serverErrors['criteria.communes']) && <small role="alert">{communeError || serverErrors['criteria.communes']}</small>}
            </div>
          </div>
          {(shown(errors.selection) || serverErrors['criteria.dateFrom']) && <Alert tone="danger">{shown(errors.selection) || serverErrors['criteria.dateFrom']}</Alert>}
        </div>}
        {step === 2 && <div className="form-section">
          <h2 className="form-section-title">Message</h2>
          {templates.isPending ? <Loading /> : templates.error ? <Alert tone="danger" action={<Button size="sm" variant="secondary" onClick={() => void templates.refetch()}>Réessayer</Button>}>{toApiError(templates.error).message}</Alert>
            : !templates.data?.length ? <EmptyState title="Aucun modèle disponible" description="Créez et activez un modèle SMS de type « Notification de facture » avant de créer une campagne." action={can('sms_templates.manage') ? <Link className="btn btn-secondary btn-sm" to="/modeles/sms">Aller aux modèles SMS</Link> : undefined} />
            : <>
              <Field label="Modèle SMS" error={shown(errors.template, 'templateId')}><select value={draft.templateId} onChange={event => set('templateId', event.target.value)}><option value="">Choisir un modèle</option>{templates.data.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}</select></Field>
              {template && <MessagePreview body={template.body} examples={examples} />}
            </>}
        </div>}
        {step === 3 && <div className="form-section">
          <h2 className="form-section-title">Récapitulatif</h2>
          <dl className="summary-list">
            <div><dt>Nom</dt><dd>{draft.name}</dd></div>
            {draft.description && <div><dt>Description</dt><dd>{draft.description}</dd></div>}
            <div><dt>Sélection</dt><dd className="campaign-criteria">{criteriaParts({ dateFrom: hasDates ? draft.dateFrom : null, dateTo: hasDates ? draft.dateTo : null, batch: draft.batch.trim() || null, communes: draft.communes }).map(part => <span key={part} className="permission-chip">{part}</span>)}</dd></div>
            <div><dt>Factures</dt><dd>Validées et impayées</dd></div>
            <div><dt>Modèle</dt><dd>{template?.name ?? '—'}</dd></div>
          </dl>
          {can('campaigns.validate') && <Toggle checked={draft.validationDefinitive} onChange={value => set('validationDefinitive', value)} label="Validation définitive" description="La campagne est validée automatiquement dès que la préparation réussit, s’il y a au moins un destinataire prêt." />}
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
  </div>
}

function MessagePreview({ body, examples }: { body: string; examples: { name: string; label: string; example: string }[] }) {
  const text = renderPreview(body, examples)
  const stats = smsStats(text)
  return <div className="campaign-preview"><div className="template-preview-head"><strong>Aperçu</strong><span>Avec des données d’exemple</span></div>
    <div className="phone"><div className="sms-bubble">{text}</div></div>
    <div className="campaign-preview-stats"><Badge tone="gray" value={`${stats.units} caractères`} /><Badge tone={stats.segments > 1 ? 'amber' : 'gray'} value={`${stats.segments} SMS`} /><Badge tone="gray" value={stats.encoding} /></div></div>
}
