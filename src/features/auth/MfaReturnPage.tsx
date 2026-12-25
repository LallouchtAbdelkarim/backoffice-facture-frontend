import { useCallback, useEffect, useRef, useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { Alert, Button } from '../../components/ui'
import { homePath, useAuth } from './AuthContext'
import { toApiError } from '../../services/api/client'

/** Attente entre deux essais quand MFA n'a pas encore validé le facteur : 2 s, 5 s, puis 10 s. */
const DELAYS = [2000, 5000, 10000]
/** Après ce délai, la page rassure l’agent et propose de réessayer à la main. */
const SLOW_AFTER = 10000
/** La transaction MFA dure 5 minutes côté Cerbere. */
const MAX_WAIT = 5 * 60 * 1000

type State = { kind: 'waiting' } | { kind: 'retry'; message: string } | { kind: 'restart'; message: string }

/** Page où MFA renvoie l'agent. Le mfa_token n'est pas ici : il est dans un cookie du serveur, la page ne fait que demander la suite. */
export function MfaReturnPage() {
  const { user, completeMfa } = useAuth()
  const navigate = useNavigate()
  const [state, setState] = useState<State>({ kind: 'waiting' })
  const [slow, setSlow] = useState(false)
  const timer = useRef<number | undefined>(undefined)
  const slowTimer = useRef<number | undefined>(undefined)
  const started = useRef(0)
  const attempts = useRef(0)
  const alive = useRef(true)
  /** Dernière version de attempt, pour que le minuteur se rappelle sans se capturer lui-même. */
  const retry = useRef<() => void>(() => {})

  /** Remet l’écran à zéro : le message « plus long que prévu » et le bouton reviennent après SLOW_AFTER. */
  const armSlow = useCallback(() => {
    window.clearTimeout(slowTimer.current)
    setSlow(false)
    slowTimer.current = window.setTimeout(() => { if (alive.current) setSlow(true) }, SLOW_AFTER)
  }, [])

  const attempt = useCallback(async () => {
    window.clearTimeout(timer.current)
    setState({ kind: 'waiting' })
    try {
      await completeMfa()
      if (alive.current) navigate('/', { replace: true })
    } catch (cause) {
      if (!alive.current) return
      const failure = toApiError(cause)
      if (failure.code === 'MFA_EN_ATTENTE') {
        if (Date.now() - started.current >= MAX_WAIT) { setState({ kind: 'retry', message: 'La vérification prend trop de temps. Terminez-la chez MFA puis réessayez.' }); return }
        const delay = DELAYS[Math.min(attempts.current++, DELAYS.length - 1)]
        timer.current = window.setTimeout(() => retry.current(), delay)
      } else if (failure.status === 503 || failure.status === 429 || failure.status === undefined) {
        setState({ kind: 'retry', message: failure.status === 429 ? 'Trop de tentatives. Patientez un instant puis réessayez.' : 'Le service de vérification est momentanément indisponible.' })
      } else {
        const message = failure.code === 'MFA_REFUSE' ? 'La vérification a été refusée.' : failure.code === 'MFA_EXPIRE' ? 'La vérification a expiré.' : failure.code === 'MFA_TOKEN_INVALIDE' ? 'Aucune vérification en cours.' : failure.message
        setState({ kind: 'restart', message })
      }
    }
  }, [completeMfa, navigate])

  useEffect(() => { retry.current = () => void attempt() }, [attempt])

  useEffect(() => {
    alive.current = true
    started.current = Date.now()
    slowTimer.current = window.setTimeout(() => { if (alive.current) setSlow(true) }, SLOW_AFTER)
    retry.current()
    return () => { alive.current = false; window.clearTimeout(timer.current); window.clearTimeout(slowTimer.current) }
  }, [])

  if (user) return <Navigate to={homePath(user)} replace />
  return <div className="login-card">
    <div className="eyebrow">VÉRIFICATION EN DEUX ÉTAPES</div>
    <h2>Finalisation de la connexion</h2>
    {state.kind === 'waiting' && <div role="status" aria-live="polite">
      <div className="page-loader"><span className="spinner" aria-hidden="true" /><span>Vérification en cours…</span></div>
      <p>Si vous venez de saisir votre code, la connexion se finalise automatiquement.</p>
      {slow && <Alert tone="info">Cela prend plus de temps que prévu. Vous pouvez réessayer maintenant.</Alert>}
    </div>}
    {state.kind === 'retry' && <div role="alert"><Alert tone="warning">{state.message}</Alert></div>}
    {state.kind === 'restart' && <div role="alert"><Alert tone="danger">{state.message} Reconnectez-vous pour recommencer.</Alert></div>}
    <div className="form-stack">
      {(state.kind === 'retry' || (state.kind === 'waiting' && slow)) && <Button variant={state.kind === 'retry' ? 'primary' : 'secondary'} onClick={() => { started.current = Date.now(); attempts.current = 0; armSlow(); void attempt() }}>Réessayer maintenant</Button>}
      {state.kind === 'restart' && <Button onClick={() => navigate('/connexion', { replace: true })}>Se reconnecter</Button>}
    </div>
  </div>
}
