import { useState, type FormEvent } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Send } from 'lucide-react'
import { Alert, Button, Card, Field, Loading, PageHeading, useToast } from '../../components/ui'
import { settingsApi } from '../../services/api/settings'
import { toApiError } from '../../services/api/client'
import type { EmailSettings } from '../../services/api/types'
import { useAuth } from '../auth/AuthContext'
import { formatDate } from '../users/shared'
import { LastTestResult, Section, StatusBadge, Toggle, secretHint, secretPlaceholder } from './SettingsParts'

type Draft = { name: string; host: string; port: string; security: 'none' | 'starttls' | 'ssl'; username: string; password: string; fromEmail: string; fromName: string; replyTo: string; timeout: string; isActive: boolean }
const toDraft = (s: EmailSettings): Draft => ({ name: s.name, host: s.host, port: String(s.port), security: s.security, username: s.username ?? '', password: '', fromEmail: s.fromEmail, fromName: s.fromName ?? '', replyTo: s.replyTo ?? '', timeout: String(s.timeout), isActive: s.isActive })
const defaultPorts = { none: '25', starttls: '587', ssl: '465' }

export function EmailSettingsPage() {
  const query = useQuery({ queryKey: ['settings', 'email'], queryFn: settingsApi.email, retry: false })
  return <div className="settings-page">
    <PageHeading title="Paramètres Email" subtitle="Configuration du serveur SMTP qui envoie les emails. Le contenu des messages se gère dans les modèles." />
    {query.isPending ? <Loading /> : query.error ? <Alert tone="danger" action={<Button size="sm" variant="secondary" onClick={() => void query.refetch()}>Réessayer</Button>}>{toApiError(query.error).message}</Alert> : <EmailForm key={query.data.updatedAt ?? 'new'} data={query.data} />}
  </div>
}

function EmailForm({ data }: { data: EmailSettings }) {
  const { can, user } = useAuth()
  const cache = useQueryClient()
  const toast = useToast()
  const editable = can('email_settings.manage')
  const [initial] = useState(() => toDraft(data))
  const [draft, setDraft] = useState(initial)
  const [to, setTo] = useState(user?.email ?? '')
  const dirty = JSON.stringify(draft) !== JSON.stringify(initial)
  const set = <K extends keyof Draft>(key: K) => (value: Draft[K]) => setDraft(current => ({ ...current, [key]: value }))
  const text = (key: keyof Draft) => ({ value: draft[key] as string, disabled: !editable, onChange: (event: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => set(key)(event.target.value as never) })
  const save = useMutation({
    mutationFn: () => settingsApi.saveEmail({ name: draft.name.trim(), host: draft.host.trim(), port: Number(draft.port), security: draft.security, username: draft.username.trim() || null, password: draft.password, fromEmail: draft.fromEmail.trim(), fromName: draft.fromName.trim() || null, replyTo: draft.replyTo.trim() || null, timeout: Number(draft.timeout), isActive: draft.isActive }),
    onSuccess: saved => { cache.setQueryData(['settings', 'email'], saved); toast('Configuration SMTP enregistrée.') },
  })
  const sendTest = useMutation({
    mutationFn: () => settingsApi.testEmail({ to: to.trim() }),
    onSuccess: async result => { await cache.invalidateQueries({ queryKey: ['settings', 'email'] }); toast(result.success ? 'Email de test envoyé.' : 'Le test a échoué.', result.success ? 'success' : 'error') },
  })
  const canTest = can('email_settings.test') && data.configured
  return <div className="settings-layout">
    <Card>
      <form className="form-stack settings-form" onSubmit={(event: FormEvent) => { event.preventDefault(); save.mutate() }}>
        {!editable && <Alert tone="info">Vous pouvez consulter cette configuration mais pas la modifier.</Alert>}
        <Section title="Serveur SMTP" description="Adresse du serveur qui envoie les emails.">
          <div className="form-grid">
            <Field label="Nom du serveur"><input required maxLength={100} placeholder="SMTP principal" {...text('name')} /></Field>
            <Field label="Hôte SMTP"><input required maxLength={255} placeholder="smtp.exemple.ma" {...text('host')} /></Field>
            <Field label="Sécurité" hint="STARTTLS (587) est recommandé."><select value={draft.security} disabled={!editable} onChange={event => { const security = event.target.value as Draft['security']; setDraft(current => ({ ...current, security, port: Object.values(defaultPorts).includes(current.port) ? defaultPorts[security] : current.port })) }}><option value="starttls">STARTTLS</option><option value="ssl">SSL / TLS</option><option value="none">Aucune (déconseillé)</option></select></Field>
            <Field label="Port"><input required type="number" min={1} max={65535} {...text('port')} /></Field>
          </div>
        </Section>
        <Section title="Authentification" description="Le mot de passe est chiffré et n’est jamais réaffiché.">
          <div className="form-grid">
            <Field label="Nom d’utilisateur (facultatif)"><input maxLength={180} autoComplete="off" {...text('username')} /></Field>
            <Field label="Mot de passe SMTP" hint={secretHint(data.hasPassword)}><input type="password" autoComplete="new-password" maxLength={255} placeholder={secretPlaceholder(data.hasPassword)} {...text('password')} /></Field>
          </div>
        </Section>
        <Section title="Expéditeur">
          <div className="form-grid">
            <Field label="Adresse d’expédition"><input required type="email" maxLength={180} placeholder="noreply@srm-gon.ma" {...text('fromEmail')} /></Field>
            <Field label="Nom d’expéditeur (facultatif)"><input maxLength={100} placeholder="SRM Guelmim Oued Noun" {...text('fromName')} /></Field>
            <Field label="Adresse de réponse (facultatif)"><input type="email" maxLength={180} {...text('replyTo')} /></Field>
            <Field label="Timeout (secondes)"><input required type="number" min={1} max={60} {...text('timeout')} /></Field>
          </div>
        </Section>
        <Section title="Activation">
          <Toggle checked={draft.isActive} onChange={set('isActive')} disabled={!editable} label="Activer le serveur SMTP" description="Un serveur inactif n’envoie aucun email." />
        </Section>
        {save.error && <Alert tone="danger">{toApiError(save.error).message}</Alert>}
        {editable && <div className="settings-footer">
          {dirty && <span className="settings-dirty" role="status">Modifications non enregistrées</span>}
          <Button type="button" variant="secondary" disabled={!dirty || save.isPending} onClick={() => setDraft(initial)}>Annuler</Button>
          <Button type="submit" loading={save.isPending} disabled={!dirty}>Enregistrer</Button>
        </div>}
      </form>
    </Card>
    <aside className="settings-side" aria-label="État et test">
      <Card>
        <div className="settings-card-title"><h2>État</h2><StatusBadge configured={data.configured} active={data.isActive} /></div>
        <dl className="settings-meta"><div><dt>Serveur</dt><dd>{data.name || '—'}</dd></div><div><dt>Dernière modification</dt><dd>{formatDate(data.updatedAt, true)}</dd></div></dl>
        <LastTestResult test={data.lastTest} />
      </Card>
      {can('email_settings.test') && <Card>
        <div className="settings-card-title"><h2>Tester l’envoi</h2></div>
        <form className="settings-test-form" onSubmit={(event: FormEvent) => { event.preventDefault(); sendTest.mutate() }}>
          <Field label="Envoyer le test à"><input required type="email" value={to} onChange={event => setTo(event.target.value)} disabled={!canTest} /></Field>
          {sendTest.error && <Alert tone="danger">{toApiError(sendTest.error).message}</Alert>}
          <Button type="submit" variant="secondary" loading={sendTest.isPending} disabled={!canTest || dirty}><Send size={15} aria-hidden="true" />Envoyer un email de test</Button>
          <p className="settings-test-note">{!data.configured ? 'Enregistrez la configuration avant de tester.' : dirty ? 'Enregistrez vos modifications avant de tester.' : 'Aucun email n’est envoyé tant que vous ne cliquez pas.'}</p>
        </form>
      </Card>}
    </aside>
  </div>
}
