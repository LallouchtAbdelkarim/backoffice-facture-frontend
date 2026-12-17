import { NavLink } from 'react-router-dom'
import { ShieldCheck, Users } from 'lucide-react'
import { useAuth } from '../auth/AuthContext'

export function UsersTabs() {
  const { can } = useAuth()
  const tabs = [
    { to: '/utilisateurs', label: 'Agents', icon: Users, permission: 'users.read' },
    { to: '/utilisateurs/profils', label: 'Profils et permissions', icon: ShieldCheck, permission: 'profiles.read' },
  ].filter(tab => can(tab.permission))
  if (tabs.length < 2) return null
  return <nav className="tabs" aria-label="Gestion des accès">{tabs.map(({ to, label, icon: Icon }) => <NavLink key={to} to={to} end className={({ isActive }) => `tab ${isActive ? 'is-active' : ''}`}><Icon size={16} />{label}</NavLink>)}</nav>
}
