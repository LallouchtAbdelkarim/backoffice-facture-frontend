import { useEffect, useState, type FormEvent } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Pencil, Power, ShieldCheck, UserCheck, UserX, Users, FilterX } from 'lucide-react'
import { Alert, Avatar, Badge, Button, Card, CardHeader, Dialog, EmptyState, Field, IconButton, PageHeading, Pagination, SearchInput, StatCard, TableSkeleton, useToast } from '../../components/ui'
import { agentsApi, type AgentSort } from '../../services/api/agents'
import { toApiError } from '../../services/api/client'
import type { Agent, AgentInput, Profile } from '../../services/api/types'
import { useAuth } from '../auth/AuthContext'
import { UsersTabs } from './UsersTabs'
import { categoryLabel, formatDate, groupBy, permissionLabel, SortHeader, type SortState } from './shared'
import './users-page.css'

type Editor = { mode: 'edit' | 'profile' | 'status'; agent: Agent }
const fullName = (agent: Agent) => `${agent.firstName ?? ''} ${agent.lastName}`.trim()
const COLUMNS = 7

export function UsersPage() {
  const { user, can, reload } = useAuth()
  const cache = useQueryClient()
  const toast = useToast()
  const [search, setSearch] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [profileCode, setProfileCode] = useState('')
  const [isActive, setIsActive] = useState('')
  const [sort, setSort] = useState<SortState<AgentSort>>({ key: 'createdAt', direction: 'desc' })
  const [page, setPage] = useState(1)
  const [editor, setEditor] = useState<Editor | null>(null)
  useEffect(() => { const timeout = setTimeout(() => { setDebouncedSearch(search); setPage(1) }, 300); return () => clearTimeout(timeout) }, [search])
  const query = useQuery({ queryKey: ['agents', debouncedSearch, profileCode, isActive, sort, page], queryFn: () => agentsApi.list({ search: debouncedSearch, page, profileCode: profileCode || undefined, isActive: isActive || undefined, sort: sort.key, direction: sort.direction }), retry: false, placeholderData: previous => previous })
  const totals = useQuery({ queryKey: ['agents', 'totals'], queryFn: async () => { const [all, active] = await Promise.all([agentsApi.list({ search: '', page: 1 }), agentsApi.list({ search: '', page: 1, isActive: 'true' })]); return { all: all.pagination.total, active: active.pagination.total } }, retry: false })
  const profiles = useQuery({ queryKey: ['profiles'], queryFn: agentsApi.profiles, enabled: can('profiles.read'), retry: false })
  const rows = query.data?.items ?? []
  const total = query.data?.pagination.total ?? 0
  const filtered = Boolean(debouncedSearch || profileCode || isActive)
  function resetFilters() { setSearch(''); setDebouncedSearch(''); setProfileCode(''); setIsActive(''); setPage(1) }
  async function saved(message: string, agent?: Agent) {
    setEditor(null); toast(message)
    await cache.invalidateQueries({ queryKey: ['agents'] })
    if (agent?.id === user?.id) await reload()
  }
  const stat = (value: number | undefined, failed: boolean) => failed ? '—' : value
  return <div className="users-page">
    <PageHeading title="Agents et accès" subtitle="Les comptes sont créés dans Sésame. Ici, donnez à chaque agent son profil et son accès au backoffice." />
    <UsersTabs />
    <div className="stat-grid">
      <StatCard icon={Users} label="Agents" value={stat(totals.data?.all, totals.isError)} hint="Tous les comptes" />
      <StatCard icon={UserCheck} tone="green" label="Actifs" value={stat(totals.data?.active, totals.isError)} hint="Peuvent se connecter" />
      <StatCard icon={UserX} tone="amber" label="Inactifs" value={stat(totals.data && totals.data.all - totals.data.active, totals.isError)} hint="Accès suspendu" />
      <StatCard icon={ShieldCheck} tone="purple" label="Profils" value={stat(profiles.data?.length, profiles.isError || !can('profiles.read'))} hint="Profils disponibles" />
    </div>
    <Card className="card-flush">
      <CardHeader title="Annuaire des agents" description="Chaque agent a un profil, qui définit ses droits." action={<Badge tone="gray" value={`${total} résultat(s)`} />} />
      <div className="toolbar">
        <SearchInput label="Rechercher un agent" placeholder="Nom, prénom ou email…" value={search} onChange={setSearch} />
        <select aria-label="Filtrer par profil" value={profileCode} disabled={!profiles.data} onChange={event => { setProfileCode(event.target.value); setPage(1) }}><option value="">Tous les profils</option>{profiles.data?.map(profile => <option key={profile.id} value={profile.code}>{profile.name}</option>)}</select>
        <select aria-label="Filtrer par état" value={isActive} onChange={event => { setIsActive(event.target.value); setPage(1) }}><option value="">Tous les états</option><option value="true">Actifs</option><option value="false">Inactifs</option></select>
        {filtered && <Button variant="ghost" size="sm" onClick={resetFilters}><FilterX size={15} aria-hidden="true" />Réinitialiser</Button>}
      </div>
      {profiles.error && <div className="users-inline-alert"><Alert tone="danger" action={<Button size="sm" variant="secondary" onClick={() => void profiles.refetch()}>Réessayer</Button>}>Profils : {toApiError(profiles.error).message}</Alert></div>}
      {query.error && !query.data ? <div className="users-inline-alert"><Alert tone="danger" action={<Button size="sm" variant="secondary" onClick={() => void query.refetch()}>Réessayer</Button>}>{toApiError(query.error).message}</Alert></div>
        : <div className="table-wrap" aria-busy={query.isFetching}><table className="users-table">
          <thead><tr>
            <SortHeader label="Agent" column="lastName" sort={sort} onSort={next => { setSort(next); setPage(1) }} />
            <th className="col-hide-md">Matricule</th><th className="col-hide-sm">Profil</th><th>État</th><th className="col-hide-md">Dernière connexion</th>
            <SortHeader className="col-hide-md" label="Créé le" column="createdAt" sort={sort} onSort={next => { setSort(next); setPage(1) }} />
            <th className="col-actions"><span className="sr-only">Actions</span></th>
          </tr></thead>
          {query.isPending ? <TableSkeleton columns={COLUMNS} rows={6} columnClasses={[undefined, 'col-hide-md', 'col-hide-sm', undefined, 'col-hide-md', 'col-hide-md']} /> : rows.length ? <tbody className={query.isPlaceholderData ? 'is-stale' : ''}>{rows.map(agent => <tr key={agent.id}>
            <td><div className="users-identity"><Avatar name={fullName(agent)} /><div><strong>{fullName(agent)}{agent.id === user?.id && <span className="users-you">Vous</span>}</strong><small>{agent.email}</small>{agent.phoneNumber && <small>{agent.phoneNumber}</small>}</div></div></td>
            <td className="users-mono col-hide-md">{agent.matricule || '—'}</td>
            <td className="col-hide-sm"><span className="users-role">{agent.profil?.name || '—'}</span><small className="users-sub">{agent.permissions.length} permission(s)</small></td>
            <td><Badge dot tone={agent.isActive ? 'green' : 'red'} value={agent.isActive ? 'Actif' : 'Inactif'} /></td>
            <td className="users-date col-hide-md">{formatDate(agent.lastLoginAt, true)}</td>
            <td className="users-date col-hide-md">{formatDate(agent.createdAt)}</td>
            <td className="col-actions"><div className="row-actions">
              {can('users.update') && <IconButton label="Modifier" icon={Pencil} onClick={() => setEditor({ mode: 'edit', agent })} />}
              {can('users.assign_profiles') && can('profiles.read') && <IconButton label="Profil" icon={ShieldCheck} onClick={() => setEditor({ mode: 'profile', agent })} />}
              {can('users.change_status') && <IconButton label={agent.isActive ? 'Désactiver' : 'Activer'} icon={Power} tone={agent.isActive ? 'danger' : 'success'} onClick={() => setEditor({ mode: 'status', agent })} />}
            </div></td>
          </tr>)}</tbody> : <tbody><tr><td colSpan={COLUMNS}>
            {filtered ? <EmptyState icon={FilterX} title="Aucun agent trouvé" description="Aucun agent ne correspond à ces critères." action={<Button variant="secondary" size="sm" onClick={resetFilters}>Réinitialiser les filtres</Button>} />
              : <EmptyState icon={Users} title="Aucun agent" description="Les agents apparaissent ici dès leur première connexion via Sésame ; ils n’ont aucun droit tant qu’un profil ne leur est pas attribué." />}
          </td></tr></tbody>}
        </table></div>}
      {query.data && total > 0 && <Pagination page={page} setPage={setPage} total={total} />}
    </Card>
    {editor && <AgentEditor editor={editor} profiles={profiles.data ?? []} ownedPermissions={user?.permissions ?? []} onClose={() => setEditor(null)} onSaved={saved} />}
  </div>
}

const messages = { edit: 'Coordonnées enregistrées.', profile: 'Profil modifié.' }

function AgentEditor({ editor, profiles, ownedPermissions, onClose, onSaved }: { editor: Editor; profiles: Profile[]; ownedPermissions: string[]; onClose: () => void; onSaved: (message: string, agent?: Agent) => Promise<void> }) {
  const { mode, agent } = editor
  const [profileId, setProfileId] = useState(agent?.profil?.id ?? '')
  const titles = { edit: 'Modifier les coordonnées', profile: 'Changer le profil', status: agent?.isActive ? 'Désactiver le compte' : 'Activer le compte' }
  const assignable = profiles.filter(profile => profile.permissions.every(permission => ownedPermissions.includes(permission.code)))
  const selected = profiles.find(profile => profile.id === profileId)
  const mutation = useMutation({ mutationFn: async (data: FormData) => {
    const text = (key: string) => String(data.get(key) ?? '').trim()
    const identity: AgentInput = { firstName: text('firstName'), lastName: text('lastName'), email: text('email'), phoneNumber: text('phoneNumber') || null, matricule: text('matricule') || null }
    if (mode === 'edit') return onSaved(messages.edit, await agentsApi.update(agent!.id, identity))
    if (mode === 'profile') return onSaved(messages.profile, await agentsApi.profile(agent!.id, profileId))
    const updated = await agentsApi.status(agent.id, !agent.isActive)
    return onSaved(updated.isActive ? 'Compte activé.' : 'Compte désactivé.', updated)
  } })
  function submit(event: FormEvent<HTMLFormElement>) { event.preventDefault(); mutation.mutate(new FormData(event.currentTarget)) }
  const deactivating = mode === 'status' && agent?.isActive
  const needsProfile = mode === 'profile'
  return <Dialog title={titles[mode]} description={`${fullName(agent)} · ${agent.email}`} size="md" onClose={() => { if (!mutation.isPending) onClose() }}>
    <form className="users-form form-stack" onSubmit={submit}>
      {mode === 'edit' && <div className="form-section">
        <h3 className="form-section-title">Identité et contact</h3>
        <div className="form-grid">
          <Field label="Prénom"><input name="firstName" required maxLength={100} defaultValue={agent?.firstName} autoComplete="off" placeholder="Fatima" /></Field>
          <Field label="Nom"><input name="lastName" required maxLength={100} defaultValue={agent?.lastName} autoComplete="off" placeholder="El Amrani" /></Field>
          <Field label="Email"><input name="email" required type="email" maxLength={180} defaultValue={agent?.email} autoComplete="off" placeholder="nom@srm-gon.ma" /></Field>
          <Field label="Téléphone (facultatif)"><input name="phoneNumber" type="tel" pattern="\+[1-9][0-9]{7,14}" placeholder="+212600000000" defaultValue={agent?.phoneNumber ?? ''} autoComplete="off" title="Format international, par exemple +212600000000" /></Field>
          <Field label="Matricule (facultatif)"><input name="matricule" maxLength={30} defaultValue={agent?.matricule ?? ''} placeholder="AG-0042" /></Field>
        </div>
      </div>}
      {needsProfile && <div className="form-section">
        <Field label="Profil"><select required value={profileId} onChange={event => setProfileId(event.target.value)}><option value="">Choisir un profil</option>{assignable.map(profile => <option key={profile.id} value={profile.id}>{profile.name}</option>)}</select></Field>
        {!assignable.length && <Alert tone="warning">Aucun profil ne peut être attribué avec vos permissions.</Alert>}
        {selected && <div className="agent-profile-preview">
          <div className="agent-profile-preview-head"><strong>Ce profil donne accès à</strong><Badge tone="blue" value={`${selected.permissions.length} permission(s)`} /></div>
          {selected.permissions.length ? groupBy(selected.permissions, permission => permission.categorie).map(([category, items]) => <div key={category} className="agent-profile-preview-group"><span>{categoryLabel(category)}</span><div>{items.map(permission => <span key={permission.id} className="permission-chip">{permissionLabel(permission.code)}</span>)}</div></div>) : <p className="muted">Aucune permission.</p>}
        </div>}
      </div>}
      {mode === 'status' && <Alert tone={deactivating ? 'warning' : 'info'}>{deactivating ? 'Cet agent ne pourra plus se connecter. Ses sessions en cours seront révoquées.' : 'Cet agent pourra à nouveau se connecter avec son compte Sésame.'}</Alert>}
      {mutation.error && <Alert tone="danger">{toApiError(mutation.error).message}</Alert>}
      <div className="actions">
        <Button type="button" variant="secondary" disabled={mutation.isPending} onClick={onClose}>Annuler</Button>
        <Button type="submit" variant={deactivating ? 'danger' : 'primary'} loading={mutation.isPending} disabled={needsProfile && !profileId}>Confirmer</Button>
      </div>
    </form>
  </Dialog>
}
