import { apiClient } from './client'
import type { Campaign, CampaignEvent, CampaignInput, CampaignList, RecipientList } from './types'

export type CampaignListParams = { page: number; search?: string; status?: string; from?: string; to?: string }
export type RecipientParams = { page: number; limit?: number; status?: string; reason?: string; search?: string; sendStatus?: string }
export const CAMPAIGN_PAGE_SIZE = 10
export const RECIPIENT_PAGE_SIZE = 20

export const campaignsApi = {
  list: async (params: CampaignListParams) => (await apiClient.get<CampaignList>('/campaigns', { params: { ...params, limit: CAMPAIGN_PAGE_SIZE } })).data,
  get: async (id: string) => (await apiClient.get<Campaign>(`/campaigns/${id}`)).data,
  create: async (input: CampaignInput) => (await apiClient.post<Campaign>('/campaigns', input)).data,
  update: async (id: string, input: CampaignInput) => (await apiClient.put<Campaign>(`/campaigns/${id}`, input)).data,
  prepare: async (id: string) => (await apiClient.post<Campaign>(`/campaigns/${id}/prepare`)).data,
  validate: async (id: string) => (await apiClient.post<Campaign>(`/campaigns/${id}/validate`)).data,
  schedule: async (id: string, scheduledAt: string) => (await apiClient.post<Campaign>(`/campaigns/${id}/schedule`, { scheduledAt })).data,
  unschedule: async (id: string) => (await apiClient.post<Campaign>(`/campaigns/${id}/unschedule`)).data,
  execute: async (id: string) => (await apiClient.post<Campaign>(`/campaigns/${id}/execute`)).data,
  pause: async (id: string) => (await apiClient.post<Campaign>(`/campaigns/${id}/pause`)).data,
  cancel: async (id: string) => (await apiClient.post<Campaign>(`/campaigns/${id}/cancel`)).data,
  resume: async (id: string) => (await apiClient.post<Campaign>(`/campaigns/${id}/resume`)).data,
  recipients: async (id: string, params: RecipientParams) => (await apiClient.get<RecipientList>(`/campaigns/${id}/recipients`, { params: { limit: RECIPIENT_PAGE_SIZE, ...params } })).data,
  history: async (id: string) => (await apiClient.get<{ items: CampaignEvent[] }>(`/campaigns/${id}/history`)).data.items,
}
