import axios, { AxiosError } from 'axios'
import type { Agent, Session } from './types'

const options = { baseURL: import.meta.env.VITE_API_BASE_URL?.trim() || '/api/v1', timeout: 15_000, withCredentials: true, headers: { Accept: 'application/json' } }
export const apiClient = axios.create(options)
const sessionClient = axios.create(options)
let token: string | null = null
let identity: Agent | null = null
let refreshing: Promise<Agent> | null = null
const listeners = new Set<(agent: Agent | null) => void>()
export function subscribeSession(listener: (agent: Agent | null) => void) { listeners.add(listener); return () => { listeners.delete(listener) } }
export function clearSession() { token = null; identity = null; listeners.forEach(listener => listener(null)) }
function accept(session: Session) { token = session.accessToken; identity = session.user; listeners.forEach(listener => listener(identity)); return session.user }
function csrf() { return decodeURIComponent(document.cookie.split('; ').find(value => value.startsWith('bo_csrf='))?.slice(8) || '') }

export async function refreshSession(): Promise<Agent> {
  if (!refreshing) {
    const request = async () => accept((await sessionClient.post<Session>('/auth/refresh', {}, { headers: { 'X-CSRF-Token': csrf() } })).data)
    // Serialize cookie rotation between tabs as well as requests in this tab.
    refreshing = (navigator.locks ? navigator.locks.request('backoffice-refresh', request) : request())
      .catch(error => { if (axios.isAxiosError(error) && [401, 403].includes(error.response?.status || 0)) clearSession(); throw error })
      .finally(() => { refreshing = null })
  }
  return refreshing
}
export async function restoreSession() { if (identity) return identity; if (!csrf()) return null; return refreshSession() }
export async function loginSession(email: string, password: string) { return accept((await sessionClient.post<Session>('/auth/login', { email, password })).data) }
export async function logoutSession() { await apiClient.post('/auth/logout', {}); clearSession() }
/** Public : un mot de passe temporaire ne donne pas de session (la connexion répond MOT_DE_PASSE_A_CHANGER). Sésame vérifie l'ancien mot de passe et ferme toutes les sessions du compte. */
export async function changePassword(email: string, currentPassword: string, newPassword: string) { await sessionClient.post('/auth/password', { email, currentPassword, newPassword }); clearSession() }
export async function reloadIdentity() { const { data } = await apiClient.get<Agent>('/auth/me'); identity = data; listeners.forEach(listener => listener(data)); return data }

apiClient.interceptors.request.use(config => {
  if (token) config.headers.set('Authorization', `Bearer ${token}`)
  if (config.url === '/auth/logout') config.headers.set('X-CSRF-Token', csrf())
  return config
})
apiClient.interceptors.response.use(response => response, async (error: AxiosError<{ error?: { code?: string } }>) => {
  const config = error.config as (typeof error.config & { retried?: boolean })
  if (error.response?.status === 401 && config && !config.retried && config.url !== '/auth/password') {
    config.retried = true
    await refreshSession()
    return apiClient.request(config)
  }
  return Promise.reject(error)
})

export function toApiError(error: unknown): { status?: number; code?: string; message: string } {
  if (axios.isAxiosError(error)) {
    const body = error.response?.data?.error
    const violations = Array.isArray(body?.violations) ? body.violations.map((item: { field: string; message: string }) => `${item.field} : ${item.message}`).join(' ') : ''
    return { status: error.response?.status, code: body?.code, message: violations || body?.message || (error.response ? 'Une erreur est survenue. Réessayez.' : 'Connexion au serveur impossible. Vérifiez que le backend est démarré.') }
  }
  return { message: error instanceof Error ? error.message : 'Erreur inattendue.' }
}

/** Validation errors of the API keyed by field name, such as { 'criteria.dateFrom': 'Indiquez une période.' }. */
export function apiFieldErrors(error: unknown): Record<string, string> {
  if (!axios.isAxiosError(error)) return {}
  const violations = error.response?.data?.error?.violations
  if (!Array.isArray(violations)) return {}
  return Object.fromEntries(violations.filter((item: { field?: string; message?: string }) => item.field && item.message).map((item: { field: string; message: string }) => [item.field, item.message]))
}
