import { useState, type FormEvent } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Send } from 'lucide-react'
import { Alert, Button, Card, Field, Loading, PageHeading, useToast } from '../../components/ui'
import { settingsApi } from '../../services/api/settings'
import { toApiError } from '../../services/api/client'
import type { SmsSettings } from '../../services/api/types'
import { useAuth } from '../auth/AuthContext'
import { formatDate } from '../users/shared'
import { LastTestResult, Section, StatusBadge, Toggle, secretHint, secretPlaceholder } from './SettingsParts'

type Draft = { name: string; url: string; port: string; httpMethod: 'POST' | 'PUT'; format: 'json' | 'form'; senderId: string; apiKey: string; apiSecret: string; retries: string; timeout: string; rateLimit: string; isActive: boolean }
const toDraft = (s: SmsSettings): Draft => ({ name: s.name, url: s.url, port: s.port?.toString() ?? '', httpMethod: s.httpMethod, format: s.format, senderId: s.senderId ?? '', apiKey: '', apiSecret: '', retries: String(s.retries), timeout: String(s.timeout), rateLimit: s.rateLimit?.toString() ?? '', isActive: s.isActive })

export function SmsSettingsPage() {
  const query = useQuery({ queryKey: ['settings', 'sms'], queryFn: settingsApi.sms, retry: false })
  return <div className="settings-page">
    <PageHeading title="Paramètres SMS" subtitle="Configuration du serveur qui transmet les SMS. Le texte des messages se gère dans les modèles." />
    {query.isPending ? <Loading /> : query.error ? <Alert tone="danger" action={<Button size="sm" variant="secondary" onClick={() => void query.refetch()}>Réessayer</Button>}>{toApiError(query.error).message}</Alert> : <SmsForm key={query.data.updatedAt ?? 'new'} data={query.data} />}
  </div>
}

function SmsForm({ data }: { data: SmsSettings }) {
  const { can } = useAuth()
  const cache = useQueryClient()
  const toast = useToast()
  const editable = can('sms_settings.manage')
  const [initial] = useState(() => toDraft(data))
  const [draft, setDraft] = useState(initial)
  const [test, setTest] = useState({ phoneNumber: '', message: 'Test de configuration du serveur SMS.' })
  const dirty = JSON.stringify(draft) !== JSON.stringify(initial)
  const set = <K extends keyof Draft>(key: K) => (value: Draft[K]) => setDraft(current => ({ ...current, [key]: value }))
  const text = (key: keyof Draft) => ({ value: draft[key] as string, disabled: !editable, onChange: (event: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => set(key)(event.target.value as never) })
  const save = useMutation({
    mutationFn: () => settingsApi.saveSms({ name: draft.name.trim(), url: draft.url.trim(), port: draft.port ? Number(draft.port) : null, httpMethod: draft.httpMethod, format: draft.format, senderId: draft.senderId.trim() || null, apiKey: draft.apiKey, apiSecret: draft.apiSecret, retries: Number(draft.retries), timeout: Number(draft.timeout), rateLimit: draft.rateLimit ? Number(draft.rateLimit) : null, isActive: draft.isActive }),
    onSuccess: async saved => { cache.setQueryData(['settings', 'sms'], saved); toast('Configuration SMS enregistrée.') },
  })
  const sendTest = useMutation({
    mutationFn: () => settingsApi.testSms(test),
    onSuccess: async result => { await cache.invalidateQueries({ queryKey: ['settings', 'sms'] }); toast(result.success ? 'Le serveur SMS a accepté le message de test.' : 'Le test a échoué.', result.success ? 'success' : 'error') },
  })
  function submit(event: FormEvent<HTMLFormElement>) { event.preventDefault(); save.mutate() }
  function submitTest(event: FormEvent<HTMLFormElement>) { event.preventDefault(); sendTest.mutate() }
  const canTest = can('sms_settings.test') && data.configured
  return <div className="settings-layout">
    <Card>
      <form className="form-stack settings-form" onSubmit={submit}>
        {!editable && <Alert tone="info">Vous pouvez consulter cette configuration mais pas la modifier.</Alert>}
        <Section title="Informations générales" description="Identification du serveur SMS.">
          <div className="form-grid">
            <Field label="Nom du serveur"><input required maxLength={100} placeholder="SMS Provider" {...text('name')} /></Field>
            <Field label="Type de connexion"><div className="settings-readonly">API HTTP / HTTPS</div></Field>
            <Field label="URL du serveur" className="full-width" hint="Adresse complète de l’API, par exemple https://api.provider.ma/v1/sms."><input required type="url" maxLength={500} placeholder="https://" {...text('url')} /></Field>
            <Field label="Port (facultatif)" hint="Remplace le port de l’URL."><input type="number" min={1} max={65535} placeholder="443" {...text('port')} /></Field>
          </div>
        </Section>
        <Section title="Authentification" description="Ces valeurs sont chiffrées et ne sont jamais réaffichées.">
          <div className="form-grid">
            <Field label="API Key" hint={secretHint(data.hasApiKey)}><input type="password" autoComplete="off" maxLength={255} placeholder={secretPlaceholder(data.hasApiKey)} {...text('apiKey')} /></Field>
            <Field label="API Secret" hint={secretHint(data.hasApiSecret)}><input type="password" autoComplete="off" maxLength={255} placeholder={secretPlaceholder(data.hasApiSecret)} {...text('apiSecret')} /></Field>
            <Field label="Sender ID (facultatif)" hint="Nom ou numéro affiché comme expéditeur."><input maxLength={40} placeholder="SRM-GON" {...text('senderId')} /></Field>
          </div>
        </Section>
        <Section title="Paramètres d’envoi">
          <div className="form-grid">
            <Field label="HTTP Method"><select {...text('httpMethod')}><option>POST</option><option>PUT</option></select></Field>
            <Field label="Format du message"><select {...text('format')}><option value="json">JSON</option><option value="form">Formulaire (x-www-form-urlencoded)</option></select></Field>
            <Field label="Nombre de tentatives" hint="Nouvelles tentatives après un échec (0 à 5)."><input required type="number" min={0} max={5} {...text('retries')} /></Field>
            <Field label="Timeout (secondes)" hint="Au-delà, le résultat est considéré comme inconnu."><input required type="number" min={1} max={60} {...text('timeout')} /></Field>
            <Field label="Débit maximum (SMS par minute, facultatif)"><input type="number" min={1} max={10000} placeholder="Illimité" {...text('rateLimit')} /></Field>
          </div>
        </Section>
        <Section title="Activation">
          <Toggle checked={draft.isActive} onChange={set('isActive')} disabled={!editable} label="Activer le serveur SMS" description="Un serveur inactif n’est utilisé par aucune campagne." />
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
      {can('sms_settings.test') && <Card>
        <div className="settings-card-title"><h2>Tester l’envoi</h2></div>
        <form className="settings-test-form" onSubmit={submitTest}>
          <Field label="Numéro de test"><input required type="tel" pattern="\+[1-9][0-9]{7,14}" placeholder="+212600000000" value={test.phoneNumber} onChange={event => setTest({ ...test, phoneNumber: event.target.value })} disabled={!canTest} /></Field>
          <Field label="Message de test"><textarea required rows={3} maxLength={320} value={test.message} onChange={event => setTest({ ...test, message: event.target.value })} disabled={!canTest} /></Field>
          {sendTest.error && <Alert tone="danger">{toApiError(sendTest.error).message}</Alert>}
          <Button type="submit" variant="secondary" loading={sendTest.isPending} disabled={!canTest || dirty}><Send size={15} aria-hidden="true" />Envoyer un SMS de test</Button>
          <p className="settings-test-note">{!data.configured ? 'Enregistrez la configuration avant de tester.' : dirty ? 'Enregistrez vos modifications avant de tester.' : 'Aucun SMS n’est envoyé tant que vous ne cliquez pas.'}</p>
        </form>
      </Card>}
    </aside>
  </div>
}
