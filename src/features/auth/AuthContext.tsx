import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { completeMfa as completeMfaSession, loginSession, logoutSession, reloadIdentity, restoreSession, subscribeSession, toApiError } from '../../services/api/client'
import type { Agent, MfaStep } from '../../services/api/types'

type Identity = Agent & { name: string }
type Auth = { user: Identity | null; loading: boolean; error: string; retry: () => void; login: (email: string, password: string) => Promise<MfaStep | null>; completeMfa: () => Promise<void>; logout: () => Promise<void>; reload: () => Promise<void>; can: (permission: string) => boolean }
const AuthContext = createContext<Auth | null>(null)
const asIdentity = (agent: Agent | null): Identity | null => agent ? { ...agent, name: `${agent.firstName ?? ''} ${agent.lastName}`.trim() } : null

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<Identity | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [attempt, setAttempt] = useState(0)
  const cache = useQueryClient()
  useEffect(() => {
    let active = true
    const unsubscribe = subscribeSession(agent => { if (active) { setUser(asIdentity(agent)); if (!agent) cache.clear() } })
    restoreSession().then(agent => { if (active) setUser(asIdentity(agent)) }).catch(cause => {
      if (active && ![401, 403].includes(toApiError(cause).status || 0)) setError(toApiError(cause).message)
    }).finally(() => { if (active) setLoading(false) })
    return () => { active = false; unsubscribe() }
  }, [cache, attempt])
  async function login(email: string, password: string): Promise<MfaStep | null> { cache.clear(); const result = await loginSession(email.trim(), password); return 'mfaRequired' in result ? result : null }
  async function completeMfa() { cache.clear(); await completeMfaSession() }
  async function logout() { await logoutSession(); cache.clear() }
  async function reload() { await reloadIdentity() }
  function retry() { setLoading(true); setError(''); setAttempt(value => value + 1) }
  return <AuthContext.Provider value={{ user, loading, error, retry, login, completeMfa, logout, reload, can: permission => !!user?.permissions.includes(permission) }}>{children}</AuthContext.Provider>
}
export function useAuth() { const context = useContext(AuthContext); if (!context) throw new Error('AuthProvider absent'); return context }
export function homePath(user: Identity | null) { const p = user?.permissions ?? []; return p.includes('dashboard.read') ? '/dashboard' : p.includes('users.read') ? '/utilisateurs' : '/acces-refuse' }
