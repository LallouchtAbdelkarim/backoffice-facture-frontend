import { apiClient } from './client'
import type { PermissionItem, Profile, ProfileInput } from './types'

export const profilesApi = {
  list: async () => (await apiClient.get<{ items: Profile[] }>('/profils')).data.items,
  permissions: async () => (await apiClient.get<{ items: PermissionItem[] }>('/permissions')).data.items,
  create: async (input: ProfileInput & { code: string; permissionIds: string[] }) => (await apiClient.post<Profile>('/profils', input)).data,
  update: async (id: string, input: ProfileInput) => (await apiClient.patch<Profile>(`/profils/${id}`, input)).data,
  setPermissions: async (id: string, permissionIds: string[]) => (await apiClient.put<Profile>(`/profils/${id}/permissions`, { permissionIds })).data,
}
