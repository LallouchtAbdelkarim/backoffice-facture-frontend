import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Eye, KeyRound, Lock, Pencil, Plus, ShieldCheck, Users } from 'lucide-react'
import { Alert, Badge, Button, Dialog, EmptyState, Field, PageHeading, SearchInput, Skeleton, StatCard, useToast } from '../../components/ui'
import { profilesApi } from '../../services/api/profiles'
import { toApiError } from '../../services/api/client'
import type { PermissionItem, Profile } from '../../services/api/types'
import { useAuth } from '../auth/AuthContext'
import { UsersTabs } from './UsersTabs'
import { categoryLabel, groupBy, permissionLabel } from './shared'
import './users-page.css'

type Editor = { mode: 'create' | 'edit' | 'permissions'; profile?: Profile }
// The backend refuses any change to the permissions of this profile.
const PROTECTED_PROFILE = 'ADMINISTRATOR'

export function ProfilesPage() {
  const { user, can, reload } = useAuth()
  const cache = useQueryClient()
  const toast = useToast()
  const [editor, setEditor] = useState<Editor | null>(null)
  const profiles = useQuery({ queryKey: ['profiles'], queryFn: profilesApi.list, retry: false })
  const permissions = useQuery({ queryKey: ['permissions'], queryFn: profilesApi.permissions, enabled: can('roles.read'), retry: false })
  const rows = profiles.data ?? []
  async function saved(profile: Profile, message: string) {
    setEditor(null); toast(message)
    await cache.invalidateQueries({ queryKey: ['profiles'] })
    await cache.invalidateQueries({ queryKey: ['agents'] })
    if (profile.id === user?.profil?.id) await reload()
  }
  const canCreate = can('profiles.create') && can('roles.read')
  const canAssign = can('profiles.assign_roles') && can('roles.read')
  return <div className="users-page">
    <PageHeading title="Profils et permissions" subtitle="Un profil regroupe des permissions. Chaque agent reçoit un profil." action={canCreate ? <Button onClick={() => setEditor({ mode: 'create' })}><Plus size={16} aria-hidden="true" /> Nouveau profil</Button> : undefined} />
    <UsersTabs />
    <div className="stat-grid">
      <StatCard icon={ShieldCheck} tone="purple" label="Profils" value={profiles.isError ? '—' : profiles.data?.length} hint={profiles.data ? `${rows.filter(profile => profile.isSystem).length} profil(s) système` : undefined} />
      <StatCard icon={Users} label="Agents rattachés" value={profiles.isError ? '—' : profiles.data?.reduce((sum, profile) => sum + (profile.userCount ?? 0), 0)} hint="Tous profils confondus" />
      <StatCard icon={KeyRound} tone="green" label="Permissions" value={permissions.isError || !can('roles.read') ? '—' : permissions.data?.length} hint="Disponibles dans le catalogue" />
    </div>
    {permissions.error && <Alert tone="danger">Permissions : {toApiError(permissions.error).message}</Alert>}
    {profiles.isPending ? <div className="profiles-grid" aria-hidden="true">{Array.from({ length: 4 }, (_, index) => <div key={index} className="profile-card profile-card-skeleton"><Skeleton width="55%" height={16} /><Skeleton width="35%" /><Skeleton height={54} /><Skeleton width="80%" /></div>)}</div>
      : profiles.error ? <Alert tone="danger" action={<Button size="sm" variant="secondary" onClick={() => void profiles.refetch()}>Réessayer</Button>}>{toApiError(profiles.error).message}</Alert>
      : rows.length ? <div className="profiles-grid">{rows.map(profile => <ProfileCard key={profile.id} profile={profile} canUpdate={can('profiles.update')} canAssign={canAssign} onEdit={() => setEditor({ mode: 'edit', profile })} onPermissions={() => setEditor({ mode: 'permissions', profile })} />)}</div>
      : <div className="card"><EmptyState icon={ShieldCheck} title="Aucun profil" description="Créez un profil pour attribuer des droits aux agents." action={canCreate ? <Button size="sm" onClick={() => setEditor({ mode: 'create' })}><Plus size={15} aria-hidden="true" />Nouveau profil</Button> : undefined} /></div>}
    {editor && <ProfileEditor editor={editor} permissions={permissions.data ?? []} permissionsLoading={permissions.isPending} ownedPermissions={user?.permissions ?? []} onClose={() => setEditor(null)} onSaved={saved} />}
  </div>
}

function ProfileCard({ profile, canUpdate, canAssign, onEdit, onPermissions }: { profile: Profile; canUpdate: boolean; canAssign: boolean; onEdit: () => void; onPermissions: () => void }) {
  const modules = groupBy(profile.permissions, permission => permission.categorie)
  const locked = profile.code === PROTECTED_PROFILE
  return <article className="profile-card" aria-labelledby={`profile-${profile.id}`}>
    <div className="profile-card-head">
      <span className={`profile-icon ${profile.isSystem ? 'profile-icon-system' : ''}`}><ShieldCheck size={19} aria-hidden="true" /></span>
      <div>
        <h3 id={`profile-${profile.id}`}>{profile.name}</h3>
        <div className="profile-card-badges"><Badge className="badge-mono" tone="gray" value={profile.code} />{profile.isSystem && <Badge tone="blue" value="Système" />}{locked && <Badge tone="amber" value="Protégé" />}</div>
      </div>
    </div>
    <p className="profile-card-desc">{profile.description || 'Aucune description.'}</p>
    <div className="profile-card-metrics">
      <div><strong>{profile.userCount ?? 0}</strong><span>agent(s)</span></div>
      <div><strong>{profile.permissions.length}</strong><span>permission(s)</span></div>
    </div>
    <div className="profile-card-modules" aria-label="Modules couverts">{modules.length ? modules.map(([category, items]) => <span key={category} className="permission-chip">{categoryLabel(category)} · {items.length}</span>) : <span className="muted">Aucune permission</span>}</div>
    {(canUpdate || canAssign) && <div className="profile-card-actions">
      {canUpdate && <Button size="sm" variant="secondary" onClick={onEdit} aria-label={`Modifier ${profile.name}`}><Pencil size={14} aria-hidden="true" />Modifier</Button>}
      {canAssign && <Button size="sm" variant="secondary" onClick={onPermissions} aria-label={`${locked ? 'Voir les permissions de' : 'Permissions de'} ${profile.name}`}>{locked ? <Eye size={14} aria-hidden="true" /> : <KeyRound size={14} aria-hidden="true" />}{locked ? 'Voir les permissions' : 'Permissions'}</Button>}
    </div>}
  </article>
}

function GroupCheckbox({ checked, indeterminate, disabled, onChange, label }: { checked: boolean; indeterminate: boolean; disabled: boolean; onChange: () => void; label: string }) {
  const ref = useRef<HTMLInputElement>(null)
  useEffect(() => { if (ref.current) ref.current.indeterminate = indeterminate }, [indeterminate])
  return <input ref={ref} type="checkbox" checked={checked} disabled={disabled} onChange={onChange} aria-label={label} />
}

function ProfileEditor({ editor, permissions, permissionsLoading, ownedPermissions, onClose, onSaved }: { editor: Editor; permissions: PermissionItem[]; permissionsLoading: boolean; ownedPermissions: string[]; onClose: () => void; onSaved: (profile: Profile, message: string) => Promise<void> }) {
  const { mode, profile } = editor
  const locked = mode === 'permissions' && profile?.code === PROTECTED_PROFILE
  const [selected, setSelected] = useState<Set<string>>(() => new Set(profile?.permissions.map(permission => permission.id) ?? []))
  const [filter, setFilter] = useState('')
  const groups = useMemo(() => {
    const needle = filter.trim().toLowerCase()
    return groupBy(permissions.filter(permission => !needle || `${permission.libelle} ${permissionLabel(permission.code)} ${permission.code} ${categoryLabel(permission.categorie)}`.toLowerCase().includes(needle)), permission => permission.categorie)
  }, [permissions, filter])
  const titles = { create: 'Nouveau profil', edit: 'Modifier le profil', permissions: `Permissions · ${profile?.name ?? ''}` }
  const descriptions = { create: 'Donnez un nom au profil puis choisissez ses permissions.', edit: 'Le code d’un profil ne peut pas être modifié.', permissions: locked ? 'Les permissions du profil administrateur sont protégées.' : 'Les agents de ce profil reçoivent ces permissions immédiatement.' }
  const mutation = useMutation({ mutationFn: async (data: FormData) => {
    const text = (key: string) => String(data.get(key) ?? '').trim()
    const ids = [...selected]
    if (mode === 'create') return onSaved(await profilesApi.create({ code: text('code').toUpperCase(), name: text('name'), description: text('description') || null, permissionIds: ids }), 'Profil créé.')
    if (mode === 'edit') return onSaved(await profilesApi.update(profile!.id, { name: text('name'), description: text('description') || null }), 'Profil modifié.')
    return onSaved(await profilesApi.setPermissions(profile!.id, ids), 'Permissions enregistrées.')
  } })
  const canToggle = (permission: PermissionItem) => !locked && !mutation.isPending && ownedPermissions.includes(permission.code)
  function toggle(id: string) { setSelected(current => { const next = new Set(current); if (next.has(id)) next.delete(id); else next.add(id); return next }) }
  function toggleGroup(items: PermissionItem[]) {
    const editable = items.filter(canToggle)
    const allOn = editable.every(permission => selected.has(permission.id))
    setSelected(current => { const next = new Set(current); for (const permission of editable) { if (allOn) next.delete(permission.id); else next.add(permission.id) } return next })
  }
  function submit(event: FormEvent<HTMLFormElement>) { event.preventDefault(); mutation.mutate(new FormData(event.currentTarget)) }
  const showPermissions = mode === 'create' || mode === 'permissions'
  return <Dialog title={titles[mode]} description={descriptions[mode]} size={showPermissions ? 'lg' : 'md'} onClose={() => { if (!mutation.isPending) onClose() }}>
    <form className="users-form form-stack" onSubmit={submit}>
      {(mode === 'create' || mode === 'edit') && <div className="form-section">
        {mode === 'create' && <h3 className="form-section-title">Informations</h3>}
        <div className="form-grid">
          {mode === 'create' && <Field label="Code" hint="Majuscules, chiffres et _. Il ne pourra plus être modifié."><input name="code" required pattern="[A-Za-z][A-Za-z0-9_]{1,79}" maxLength={80} placeholder="AGENT_RECOUVREMENT" style={{ textTransform: 'uppercase' }} /></Field>}
          <Field label="Nom"><input name="name" required minLength={2} maxLength={100} defaultValue={profile?.name} placeholder="Agent de recouvrement" /></Field>
          <Field label="Description (facultatif)" className="full-width"><textarea name="description" rows={2} defaultValue={profile?.description ?? ''} placeholder="À quoi sert ce profil ?" /></Field>
        </div>
      </div>}
      {showPermissions && <div className="form-section">
        {mode === 'create' && <h3 className="form-section-title">Permissions</h3>}
        <div className="permission-editor-toolbar"><SearchInput label="Filtrer les permissions" placeholder="Filtrer les permissions…" value={filter} onChange={setFilter} /><Badge tone="blue" value={`${selected.size} / ${permissions.length} sélectionnée(s)`} /></div>
        {locked ? <Alert tone="warning">Ce profil est protégé : ses permissions ne peuvent pas être modifiées.</Alert> : <Alert tone="info">Vous pouvez attribuer uniquement les permissions que vous possédez.</Alert>}
        {permissionsLoading ? <Skeleton height={160} /> : !groups.length ? <EmptyState icon={Lock} title="Aucune permission trouvée" description="Modifiez le filtre." /> : <div className="permission-groups">{groups.map(([category, items]) => {
          const editable = items.filter(canToggle)
          const count = items.filter(permission => selected.has(permission.id)).length
          const editableOn = editable.filter(permission => selected.has(permission.id)).length
          return <fieldset key={category} className="permission-group">
            <legend className="sr-only">{categoryLabel(category)}</legend>
            <div className="permission-group-head"><label><GroupCheckbox label={`Tout sélectionner : ${categoryLabel(category)}`} checked={editable.length > 0 && editableOn === editable.length} indeterminate={editableOn > 0 && editableOn < editable.length} disabled={!editable.length} onChange={() => toggleGroup(items)} />{categoryLabel(category)}</label><span>{count}/{items.length}</span></div>
            {items.map(permission => <label key={permission.id} className="permission-option"><input type="checkbox" checked={selected.has(permission.id)} disabled={!canToggle(permission)} onChange={() => toggle(permission.id)} /><span><strong>{permissionLabel(permission.code)}</strong><small>{permission.code}</small></span></label>)}
          </fieldset>
        })}</div>}
      </div>}
      {mutation.error && <Alert tone="danger">{toApiError(mutation.error).message}</Alert>}
      <div className="actions">
        <Button type="button" variant="secondary" disabled={mutation.isPending} onClick={onClose}>{locked ? 'Fermer' : 'Annuler'}</Button>
        {!locked && <Button type="submit" loading={mutation.isPending}>Confirmer</Button>}
      </div>
    </form>
  </Dialog>
}
