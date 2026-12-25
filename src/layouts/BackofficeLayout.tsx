import { Suspense, useEffect, useState } from 'react'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { LayoutDashboard, Megaphone, MessageSquare, FileText, Mail, Settings, Users, ShieldCheck, LogOut, Menu, X, ChevronRight, PanelLeftClose, PanelLeftOpen } from 'lucide-react'
import { useAuth } from '../features/auth/AuthContext'
import { toApiError } from '../services/api/client'
import { Alert, Avatar, Button, IconButton, Loading } from '../components/ui'

type NavItem = { label: string; path: string; icon: typeof LayoutDashboard; permission: string; group: string }
const nav: NavItem[] = [
  { label: 'Dashboard', path: '/dashboard', icon: LayoutDashboard, permission: 'dashboard.read', group: 'Pilotage' },
  { label: 'Campagnes', path: '/campagnes', icon: Megaphone, permission: 'campaigns.read', group: 'Pilotage' },
  { label: 'Suivi SMS', path: '/sms', icon: MessageSquare, permission: 'sms.read', group: 'Pilotage' },
  { label: 'Suivi e-mails', path: '/emails', icon: Mail, permission: 'email.read', group: 'Pilotage' },
  { label: 'Modèles SMS', path: '/modeles/sms', icon: FileText, permission: 'sms_templates.read', group: 'Modèles' },
  { label: 'Modèles Email', path: '/modeles/email', icon: Mail, permission: 'email_templates.read', group: 'Modèles' },
  { label: 'Paramètres SMS', path: '/parametres/sms', icon: Settings, permission: 'sms_settings.read', group: 'Paramètres' },
  { label: 'Paramètres Email', path: '/parametres/email', icon: Mail, permission: 'email_settings.read', group: 'Paramètres' },
  { label: 'Agents', path: '/utilisateurs', icon: Users, permission: 'users.read', group: 'Administration' },
  { label: 'Profils', path: '/utilisateurs/profils', icon: ShieldCheck, permission: 'profiles.read', group: 'Administration' },
  // Journal d’actions masqué pour l’instant : l’API d’audit répond 501 (l’identité des acteurs vient de Sésame).
  // { label: 'Journal d’actions', path: '/audit', icon: permission: 'audit.read', group: 'Administration' },
]
// Only the modules connected to the API appear in the navigation.
const isConnected = (item: NavItem) => item.path === '/dashboard' || item.path === '/sms' || item.path === '/emails' || item.path.startsWith('/utilisateurs') || item.path.startsWith('/campagnes') || item.path === '/audit' || item.path.startsWith('/parametres') || item.path.startsWith('/modeles')
const otherPages: Record<string, string> = { '/acces-refuse': 'Accès refusé' }
const COLLAPSED_KEY = 'backoffice.sidebar.collapsed'

export function BackofficeLayout() {
  const { user, can, logout } = useAuth()
  const [open, setOpen] = useState(false)
  const [collapsed, setCollapsed] = useState(() => localStorage.getItem(COLLAPSED_KEY) === '1')
  const [logoutError, setLogoutError] = useState('')
  const [loggingOut, setLoggingOut] = useState(false)
  const navigate = useNavigate()
  const location = useLocation()
  const item = nav.find(x => location.pathname === x.path) || nav.find(x => location.pathname.startsWith(x.path + '/'))
  const visible = nav.filter(x => isConnected(x) && can(x.permission))
  useEffect(() => { localStorage.setItem(COLLAPSED_KEY, collapsed ? '1' : '0') }, [collapsed])
  useEffect(() => {
    if (!open) return
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') setOpen(false) }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open])
  async function signOut() {
    setLoggingOut(true); setLogoutError('')
    try { await logout(); navigate('/connexion') } catch (error) { setLogoutError(toApiError(error).message) } finally { setLoggingOut(false) }
  }
  const name = user?.name ?? ''
  return <div className={`shell ${collapsed ? 'shell-collapsed' : ''}`}>
    {open && <div className="mobile-overlay" onClick={() => setOpen(false)} />}
    <aside className={`sidebar ${open ? 'sidebar-open' : ''}`} aria-label="Menu latéral">
      <div className="sidebar-brand">
        <img src="/srm-logo.png" alt="SRM Guelmim Oued Noun" />
        <span className="sidebar-mark" aria-hidden="true">SRM</span>
        <IconButton className="sidebar-close" label="Fermer" icon={X} onClick={() => setOpen(false)} />
      </div>
      <nav aria-label="Navigation principale">{visible.map((x, i) => {
        const Icon = x.icon
        const newGroup = x.group !== visible[i - 1]?.group
        return <div key={x.path}>
          {newGroup && <div className="nav-group"><span>{x.group}</span></div>}
          <NavLink to={x.path} onClick={() => setOpen(false)} end={x.path === '/utilisateurs'} title={collapsed ? x.label : undefined} className={({ isActive }) => `nav-link ${isActive ? 'nav-active' : ''}`}><Icon size={18} aria-hidden="true" /><span className="nav-label">{x.label}</span></NavLink>
        </div>
      })}</nav>
      <Button variant="ghost" size="sm" className="sidebar-collapse" onClick={() => setCollapsed(!collapsed)} aria-label={collapsed ? 'Déplier le menu' : 'Réduire le menu'} title={collapsed ? 'Déplier le menu' : 'Réduire le menu'}>
        {collapsed ? <PanelLeftOpen size={16} aria-hidden="true" /> : <PanelLeftClose size={16} aria-hidden="true" />}<span>Réduire le menu</span>
      </Button>
      <div className="sidebar-foot">
        <Avatar name={name} />
        <div className="sidebar-foot-text"><strong>{name}</strong><small>{user?.profil?.name ?? user?.email}</small></div>
        <IconButton label="Déconnexion" icon={LogOut} disabled={loggingOut} onClick={() => void signOut()} />
      </div>
    </aside>
    <div className="main-area">
      <header className="topbar">
        <div className="topbar-left">
          <IconButton className="mobile-menu" label="Ouvrir le menu" icon={Menu} onClick={() => setOpen(true)} aria-expanded={open} />
          <ol className="breadcrumbs" aria-label="Fil d’Ariane">
            <li>Backoffice</li>
            {item && <li><ChevronRight size={14} aria-hidden="true" />{item.group}</li>}
            <li aria-current="page"><ChevronRight size={14} aria-hidden="true" />{item?.label ?? otherPages[location.pathname] ?? 'Accueil'}</li>
          </ol>
        </div>
        <div className="topbar-user"><Avatar name={name} size="sm" /><span><strong>{name}</strong><small>{user?.email}</small></span></div>
      </header>
      <main className="content" key={location.pathname}>
        {logoutError && <Alert tone="danger">{logoutError}</Alert>}
        <Suspense fallback={<Loading />}><Outlet /></Suspense>
      </main>
    </div>
  </div>
}
