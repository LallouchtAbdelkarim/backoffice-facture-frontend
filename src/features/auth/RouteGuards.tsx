import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { Button, Loading } from '../../components/ui'
import { homePath, useAuth } from './AuthContext'
export function RequireAuth() {
  const { user, loading, error, retry } = useAuth()
  const location = useLocation()
  if (loading) return <Loading />
  if (error) return <div className="empty"><p role="alert">{error}</p><Button onClick={retry}>Réessayer</Button></div>
  if (!user) return <Navigate to="/connexion" state={{ from: location.pathname }} replace />
  return <Outlet />
}
export function RequirePermission({ permission }: { permission: string }) { const { can } = useAuth(); return can(permission) ? <Outlet /> : <Navigate to="/acces-refuse" replace /> }
export function HomeRedirect() { const { user, loading } = useAuth(); return loading ? <Loading /> : <Navigate to={user ? homePath(user) : '/connexion'} replace /> }
