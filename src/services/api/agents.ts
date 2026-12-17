import { apiClient } from './client'
import type { Agent, AgentInput, AgentList, Profile } from './types'

export type AgentSort = 'createdAt' | 'firstName' | 'lastName' | 'email'

export const agentsApi = {
  list: async (params: { search: string; page: number; isActive?: string; profileCode?: string; sort?: AgentSort; direction?: 'asc' | 'desc' }) => (await apiClient.get<AgentList>('/agents', { params: { ...params, limit: 8 } })).data,
  profiles: async () => (await apiClient.get<{ items: Profile[] }>('/profils')).data.items,
  update: async (id: string, input: AgentInput) => (await apiClient.patch<Agent>(`/agents/${id}`, input)).data,
  status: async (id: string, isActive: boolean) => (await apiClient.patch<Agent>(`/agents/${id}/status`, { isActive })).data,
  profile: async (id: string, profilId: string) => (await apiClient.put<Agent>(`/agents/${id}/profil`, { profilId })).data,
}
