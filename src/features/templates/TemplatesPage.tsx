import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { FileText, FilterX, Mail, MessageSquare, Pencil, Plus, Power } from 'lucide-react'
import { Alert, Badge, Button, Card, CardHeader, Dialog, EmptyState, Field, IconButton, PageHeading, SearchInput, TableSkeleton, useToast } from '../../components/ui'
import { templatesApi } from '../../services/api/templates'
import { toApiError } from '../../services/api/client'
import type { MessageTemplate, TemplateChannel, TemplateUsage, UsageInfo } from '../../services/api/types'
import { useAuth } from '../auth/AuthContext'
import { Toggle } from '../settings/SettingsParts'
import { formatDate } from '../users/shared'
import { renderPreview, smsStats, usedVariables } from './templateText'
import '../users/users-page.css'
import './templates-page.css'

const COLUMNS = 6
const text = {
  sms: { title: 'Modèles SMS', subtitle: 'Les messages SMS envoyés aux clients. Utilisez des variables de substitution pour personnaliser chaque message.', perm: 'sms_templates', icon: MessageSquare },
  email: { title: 'Modèles Email', subtitle: 'Les emails envoyés aux clients. Utilisez des variables de substitution pour personnaliser chaque message.', perm: 'email_templates', icon: Mail },
} as const

export function TemplatesPage({ channel }: { channel: TemplateChannel }) {
  const { can } = useAuth()
  const cache = useQueryClient()
  const toast = useToast()
  const [search, setSearch] = useState('')
  const [debounced, setDebounced] = useState('')
  const [usage, setUsage] = useState('')
  const [isActive, setIsActive] = useState('')
  const [editor, setEditor] = useState<{ template?: MessageTemplate } | null>(null)
  useEffect(() => { const timeout = setTimeout(() => setDebounced(search), 300); return () => clearTimeout(timeout) }, [search])
  const meta = text[channel]
  const manage = can(`${meta.perm}.manage`)
  const usages = useQuery({ queryKey: ['templates', channel, 'variables'], queryFn: () => templatesApi.variables(channel), retry: false, staleTime: 300_000 })
  const params = { search: debounced || undefined, usage: usage || undefined, isActive: isActive || undefined }
  const query = useQuery({ queryKey: ['templates', channel, params], queryFn: () => templatesApi.list(channel, params), retry: false, placeholderData: previous => previous })
  const rows = query.data ?? []
  const filtered = Boolean(debounced || usage || isActive)
  const usageLabel = (code: string) => usages.data?.find(item => item.code === code)?.label ?? code
  const toggle = useMutation({
    mutationFn: (template: MessageTemplate) => templatesApi.status(channel, template.id, !template.isActive),
    onSuccess: async updated => { await cache.invalidateQueries({ queryKey: ['templates', channel] }); toast(updated.isActive ? 'Modèle activé.' : 'Modèle désactivé.') },
    onError: error => toast(toApiError(error).message, 'error'),
  })
  function reset() { setSearch(''); setDebounced(''); setUsage(''); setIsActive('') }
  async function saved(message: string) { setEditor(null); toast(message); await cache.invalidateQueries({ queryKey: ['templates', channel] }); await cache.invalidateQueries({ queryKey: ['audit'] }) }
  return <div className="templates-page">
    <PageHeading title={meta.title} subtitle={meta.subtitle} action={manage ? <Button onClick={() => setEditor({})} disabled={!usages.data}><Plus size={16} aria-hidden="true" /> Nouveau modèle</Button> : undefined} />
    <Alert tone="info">Modifier un modèle ne change pas les messages déjà envoyés : seules les prochaines campagnes utilisent le nouveau texte.</Alert>
    <Card className="card-flush templates-card">
      <CardHeader title="Modèles" description="Un modèle inactif ne peut plus être choisi pour une campagne." action={<Badge tone="gray" value={`${rows.length} modèle(s)`} />} />
      <div className="toolbar">
        <SearchInput label="Rechercher un modèle" placeholder="Nom ou texte…" value={search} onChange={setSearch} />
        <select aria-label="Filtrer par usage" value={usage} onChange={event => setUsage(event.target.value)}><option value="">Tous les usages</option>{usages.data?.map(item => <option key={item.code} value={item.code}>{item.label}</option>)}</select>
        <select aria-label="Filtrer par état" value={isActive} onChange={event => setIsActive(event.target.value)}><option value="">Tous les états</option><option value="true">Actifs</option><option value="false">Inactifs</option></select>
        {filtered && <Button variant="ghost" size="sm" onClick={reset}><FilterX size={15} aria-hidden="true" />Réinitialiser</Button>}
      </div>
      {query.error && !query.data ? <div className="users-inline-alert"><Alert tone="danger" action={<Button size="sm" variant="secondary" onClick={() => void query.refetch()}>Réessayer</Button>}>{toApiError(query.error).message}</Alert></div>
        : <div className="table-wrap" aria-busy={query.isFetching}><table className="templates-table">
          <thead><tr><th>Modèle</th><th>Usage</th><th className="col-hide-md">Contenu</th><th className="col-hide-md">Variables</th><th>État</th><th className="col-actions"><span className="sr-only">Actions</span></th></tr></thead>
          {query.isPending ? <TableSkeleton columns={COLUMNS} rows={4} columnClasses={[undefined, undefined, 'col-hide-md', 'col-hide-md']} /> : rows.length ? <tbody className={query.isPlaceholderData ? 'is-stale' : ''}>{rows.map(template => <tr key={template.id}>
            <td><div className="templates-name"><span className="templates-icon"><meta.icon size={16} aria-hidden="true" /></span><div><strong>{template.name}</strong><small>Modifié le {formatDate(template.updatedAt)}</small></div></div></td>
            <td><Badge tone={template.usage === 'verification' ? 'amber' : 'blue'} value={usageLabel(template.usage)} /></td>
            <td className="col-hide-md templates-excerpt">{channel === 'email' && <strong>{template.subject}</strong>}<span>{template.body}</span></td>
            <td className="col-hide-md"><span className="templates-vars">{template.variables.length ? template.variables.length : '—'}</span></td>
            <td><Badge dot tone={template.isActive ? 'green' : 'gray'} value={template.isActive ? 'Actif' : 'Inactif'} /></td>
            <td className="col-actions"><div className="row-actions">
              <IconButton label={manage ? 'Modifier' : 'Consulter'} icon={manage ? Pencil : FileText} onClick={() => setEditor({ template })} />
              {manage && <IconButton label={template.isActive ? 'Désactiver' : 'Activer'} icon={Power} tone={template.isActive ? 'danger' : 'success'} disabled={toggle.isPending} onClick={() => toggle.mutate(template)} />}
            </div></td>
          </tr>)}</tbody> : <tbody><tr><td colSpan={COLUMNS}>
            {filtered ? <EmptyState icon={FilterX} title="Aucun modèle trouvé" description="Aucun modèle ne correspond à ces critères." action={<Button variant="secondary" size="sm" onClick={reset}>Réinitialiser les filtres</Button>} />
              : <EmptyState icon={meta.icon} title="Aucun modèle" description="Créez un premier modèle pour pouvoir l’utiliser dans une campagne." action={manage ? <Button size="sm" onClick={() => setEditor({})}><Plus size={15} aria-hidden="true" />Nouveau modèle</Button> : undefined} />}
          </td></tr></tbody>}
        </table></div>}
    </Card>
    {editor && usages.data && <TemplateEditor channel={channel} template={editor.template} usages={usages.data} readOnly={!manage} onClose={() => setEditor(null)} onSaved={saved} />}
  </div>
}

function TemplateEditor({ channel, template, usages, readOnly, onClose, onSaved }: { channel: TemplateChannel; template?: MessageTemplate; usages: UsageInfo[]; readOnly: boolean; onClose: () => void; onSaved: (message: string) => Promise<void> }) {
  const [name, setName] = useState(template?.name ?? '')
  const [usage, setUsage] = useState<TemplateUsage>(template?.usage ?? usages[0].code)
  const [subject, setSubject] = useState(template?.subject ?? '')
  const [body, setBody] = useState(template?.body ?? '')
  const [isActive, setIsActive] = useState(template?.isActive ?? true)
  const bodyRef = useRef<HTMLTextAreaElement>(null)
  const info = usages.find(item => item.code === usage) ?? usages[0]
  const allowed = useMemo(() => new Set(info.variables.map(variable => variable.name)), [info])
  const used = useMemo(() => usedVariables(`${subject}\n${body}`), [subject, body])
  const unknown = used.filter(variable => !allowed.has(variable))
  const missing = info.required.filter(variable => !used.includes(variable))
  const stats = smsStats(renderPreview(body, info.variables))
  const mutation = useMutation({
    mutationFn: () => {
      const input = { name: name.trim(), usage, subject: channel === 'email' ? subject.trim() : null, body, isActive }
      return template ? templatesApi.update(channel, template.id, input) : templatesApi.create(channel, input)
    },
    onSuccess: () => onSaved(template ? 'Modèle enregistré.' : 'Modèle créé.'),
  })
  function insert(variable: string) {
    const area = bodyRef.current
    const token = `{{${variable}}}`
    const start = area?.selectionStart ?? body.length
    const end = area?.selectionEnd ?? body.length
    setBody(`${body.slice(0, start)}${token}${body.slice(end)}`)
    requestAnimationFrame(() => { area?.focus(); area?.setSelectionRange(start + token.length, start + token.length) })
  }
  function changeUsage(next: TemplateUsage) { setUsage(next) }
  function submit(event: FormEvent) { event.preventDefault(); mutation.mutate() }
  const preview = renderPreview(body, info.variables)
  const blocked = unknown.length > 0 || missing.length > 0 || !body.trim()
  return <Dialog size="xl" title={readOnly ? 'Consulter le modèle' : template ? 'Modifier le modèle' : 'Nouveau modèle'} description={`Modèle ${channel === 'sms' ? 'SMS' : 'Email'} · variables au format {{nom}}`} onClose={() => { if (!mutation.isPending) onClose() }}>
    <form className="template-editor" onSubmit={submit}>
      <div className="template-editor-form form-stack">
        <div className="form-grid">
          <Field label="Nom du modèle"><input required maxLength={100} value={name} disabled={readOnly} onChange={event => setName(event.target.value)} placeholder="Facture standard" /></Field>
          <Field label="Usage"><select value={usage} disabled={readOnly} onChange={event => changeUsage(event.target.value as TemplateUsage)}>{usages.map(item => <option key={item.code} value={item.code}>{item.label}</option>)}</select></Field>
          {channel === 'email' && <Field label="Objet" className="full-width"><input required maxLength={200} value={subject} disabled={readOnly} onChange={event => setSubject(event.target.value)} placeholder="Votre facture {{reference_facture}}" /></Field>}
        </div>
        <div className="template-vars">
          <div className="template-vars-head"><strong>Variables de substitution</strong><span>{readOnly ? 'Remplacées par les données réelles à l’envoi.' : 'Cliquez pour insérer dans le message.'}</span></div>
          <div className="template-vars-list">{info.variables.map(variable => <button type="button" key={variable.name} className={`variable-chip ${used.includes(variable.name) ? 'is-used' : ''}`} disabled={readOnly} onClick={() => insert(variable.name)} title={`${variable.label}. Exemple : ${variable.example}`}>
            <code>{`{{${variable.name}}}`}</code><span>{variable.label}{info.required.includes(variable.name) && <abbr title="Obligatoire"> *</abbr>}</span></button>)}</div>
        </div>
        <Field label="Message" hint={usage === 'verification' ? 'Le code réel n’apparaît jamais dans l’aperçu ni dans les historiques.' : undefined}>
          <textarea ref={bodyRef} required rows={channel === 'sms' ? 6 : 12} maxLength={channel === 'sms' ? 1000 : 10000} value={body} disabled={readOnly} onChange={event => setBody(event.target.value)} placeholder={channel === 'sms' ? '{{nom_regie}} : votre facture {{reference_facture}} de {{montant}} est disponible : {{lien_facture}}' : 'Bonjour {{client_nom}},\n\nVotre facture {{reference_facture}} est disponible : {{lien_facture}}'} />
        </Field>
        {unknown.length > 0 && <Alert tone="danger">Variable(s) non autorisée(s) : {unknown.map(variable => <code key={variable}>{`{{${variable}}}`} </code>)}. Utilisez uniquement les variables listées ci-dessus.</Alert>}
        {missing.length > 0 && body.trim() !== '' && <Alert tone="warning">Variable obligatoire manquante : {missing.map(variable => <code key={variable}>{`{{${variable}}}`} </code>)}</Alert>}
        {!readOnly && <Toggle checked={isActive} onChange={setIsActive} label="Modèle actif" description="Un modèle inactif ne peut pas être choisi pour une campagne." />}
        {mutation.error && <Alert tone="danger">{toApiError(mutation.error).message}</Alert>}
      </div>
      <aside className="template-preview" aria-label="Aperçu">
        <div className="template-preview-head"><strong>Aperçu</strong><span>Avec des données d’exemple</span></div>
        {channel === 'sms' ? <>
          <div className="phone"><div className="sms-bubble">{preview || <span className="template-preview-empty">Votre message apparaîtra ici.</span>}</div></div>
          <dl className="template-stats">
            <div><dt>Caractères</dt><dd>{stats.units}</dd></div>
            <div><dt>Segments</dt><dd>{stats.segments} {stats.segments > 1 && <Badge tone="amber" value="Multiple" />}</dd></div>
            <div><dt>Encodage</dt><dd>{stats.encoding}</dd></div>
          </dl>
          {stats.encoding !== 'GSM-7' && <p className="template-preview-note">Certains caractères (ê, â, î, ô, ç, l’arabe…) imposent l’Unicode : 70 caractères par SMS au lieu de 160.</p>}
        </> : <div className="email-preview"><div className="email-preview-subject">{renderPreview(subject, info.variables) || <span className="template-preview-empty">Objet</span>}</div><div className="email-preview-body">{preview || <span className="template-preview-empty">Votre message apparaîtra ici.</span>}</div></div>}
        <p className="template-preview-note">Texte brut. Les valeurs affichées sont des exemples, pas de vraies données client.</p>
      </aside>
      <div className="actions template-actions">
        <Button type="button" variant="secondary" disabled={mutation.isPending} onClick={onClose}>{readOnly ? 'Fermer' : 'Annuler'}</Button>
        {!readOnly && <Button type="submit" loading={mutation.isPending} disabled={blocked}>Enregistrer</Button>}
      </div>
    </form>
  </Dialog>
}
