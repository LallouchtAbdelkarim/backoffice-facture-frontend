import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { Check, KeyRound } from 'lucide-react'
import { Alert, Button, Field } from '../../components/ui'
import { changePassword, toApiError } from '../../services/api/client'
import './password-page.css'

export function PasswordPage() {
  const location = useLocation()
  const [email, setEmail] = useState((location.state as { email?: string } | null)?.email ?? '')
  const [current, setCurrent] = useState('')
  const [next, setNext] = useState('')
  const [confirmation, setConfirmation] = useState('')
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)
  const navigate = useNavigate()
  const rules = [
    { label: '12 caractères minimum', ok: next.length >= 12 },
    { label: 'Différent du mot de passe actuel', ok: next.length > 0 && next !== current },
    { label: 'Confirmation identique', ok: confirmation.length > 0 && next === confirmation },
  ]
  return <div className="login-card password-page">
    <span className="password-page-icon"><KeyRound size={22} aria-hidden="true" /></span>
    <h2>Choisissez votre mot de passe</h2>
    <p>Remplacez votre mot de passe temporaire pour accéder à votre espace. Vous devrez ensuite vous reconnecter.</p>
    <form className="form-stack" onSubmit={async event => {
      event.preventDefault(); setError('')
      if (next !== confirmation) { setError('Les mots de passe ne correspondent pas.'); return }
      setPending(true)
      try { await changePassword(email.trim(), current, next); navigate('/connexion', { replace: true, state: { message: 'Mot de passe modifié. Connectez-vous avec votre nouveau mot de passe.' } }) } catch (cause) { setError(toApiError(cause).message) } finally { setPending(false) }
    }}>
      <Field label="Adresse email"><input required type="email" autoComplete="username" value={email} onChange={event => setEmail(event.target.value)} placeholder="nom@regie.ma" /></Field>
      <Field label="Mot de passe temporaire"><input required type="password" autoComplete="current-password" value={current} onChange={event => setCurrent(event.target.value)} /></Field>
      <Field label="Nouveau mot de passe (12 caractères minimum)"><input required minLength={12} type="password" autoComplete="new-password" value={next} onChange={event => setNext(event.target.value)} /></Field>
      <Field label="Confirmer le mot de passe"><input required minLength={12} type="password" autoComplete="new-password" value={confirmation} onChange={event => setConfirmation(event.target.value)} /></Field>
      <ul className="password-rules" aria-label="Règles du mot de passe">{rules.map(rule => <li key={rule.label} className={rule.ok ? 'is-ok' : ''}><Check size={14} aria-hidden="true" />{rule.label}<span className="sr-only">{rule.ok ? ' : respecté' : ' : non respecté'}</span></li>)}</ul>
      {error && <Alert tone="danger">{error}</Alert>}
      <Button type="submit" className="btn-block" loading={pending}>Changer le mot de passe</Button>
      <Link className="password-page-back" to="/connexion">Retour à la connexion</Link>
    </form>
  </div>
}
