import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import { Eye, EyeOff } from 'lucide-react'
import { Alert, Button, Field, Loading } from '../../components/ui'
import { useAuth, homePath } from './AuthContext'
import { toApiError } from '../../services/api/client'

const schema = z.object({ email: z.email('Adresse email invalide'), password: z.string().min(1, 'Mot de passe requis') })
type Values = z.infer<typeof schema>

export function LoginPage() {
  const { login, user, loading, error: restoreError, retry } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [show, setShow] = useState(false)
  const [error, setError] = useState('')
  /** Reste vrai entre la réponse 202 et le chargement de la page MFA (plusieurs secondes en dev) : le bouton garde son indicateur. */
  const [redirecting, setRedirecting] = useState(false)
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<Values>({ resolver: zodResolver(schema) })

  async function submit(values: Values) {
    setError('')
    try {
      const step = await login(values.email, values.password)
      if (step) { goToMfa(step.redirectUrl); return }
      navigate('/', { replace: true })
    } catch (cause) {
      const failure = toApiError(cause)
      // Mot de passe temporaire : Sésame n'ouvre pas de session, l'agent choisit d'abord son mot de passe.
      if (failure.code === 'MOT_DE_PASSE_A_CHANGER') { navigate('/changer-mot-de-passe', { replace: true, state: { email: values.email } }); return }
      setError(failure.message)
    }
  }

  // Redirection complète vers MFA (pas de popup ni d'iframe). Seules des adresses http(s) sont suivies.
  function goToMfa(url: string) {
    try { if (!/^https?:$/.test(new URL(url).protocol)) throw new Error() } catch { setError('Adresse de vérification invalide. Contactez l\'administrateur.'); return }
    setRedirecting(true)
    window.location.assign(url)
  }

  if (loading) return <Loading />
  if (user) return <Navigate to={homePath(user)} replace />
  return <div className="login-card">
    <div className="eyebrow">ESPACE PROFESSIONNEL</div>
    <h2>Bienvenue</h2>
    <p>Connectez-vous pour accéder au suivi des campagnes et des notifications.</p>
    <form onSubmit={handleSubmit(submit)} className="form-stack">
      <Field label="Adresse email" error={errors.email?.message}><input type="email" autoComplete="username" {...register('email')} placeholder="nom@regie.ma" /></Field>
      <div className="field"><label htmlFor="login-password">Mot de passe</label><div className="password-wrap"><input id="login-password" type={show ? 'text' : 'password'} autoComplete="current-password" {...register('password')} placeholder="Votre mot de passe" aria-invalid={errors.password ? true : undefined} /><button type="button" aria-label={show ? 'Masquer le mot de passe' : 'Afficher le mot de passe'} onClick={() => setShow(!show)}>{show ? <EyeOff size={18} /> : <Eye size={18} />}</button></div>{errors.password?.message && <small role="alert">{errors.password.message}</small>}</div>
      {error && <Alert tone="danger">{error}</Alert>}
      <Button loading={isSubmitting || redirecting} type="submit">Se connecter</Button>
    </form>
    {(location.state as { message?: string } | null)?.message && <div className="login-message"><Alert tone="success">{(location.state as { message: string }).message}</Alert></div>}
    {restoreError && <div className="login-message"><Alert tone="danger" action={<Button size="sm" variant="secondary" onClick={retry}>Réessayer</Button>}>{restoreError}</Alert></div>}
    <div className="login-form-footer">SRM Guelmim Oued Noun · Backoffice Factures</div>
  </div>
}
