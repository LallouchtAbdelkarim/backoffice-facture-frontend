import { apiClient } from './client'
import type { Campaign, CampaignEvent, CampaignInput, CampaignList, RecipientList } from './types'

export type CampaignListParams = { page: number; search?: string; status?: string; from?: string; to?: string }
export type RecipientParams = { page: number; limit?: number; status?: string; reason?: string; search?: string; sendStatus?: string; channel?: 'email'; emailStatus?: string }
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
  /** The invoice PDF of a recipient (rendered by the API from Wat.erp). The error body of a blob request is a blob too, so it is turned back into JSON. */
  invoicePdf: async (id: string, recipientId: string) => {
    try { return (await apiClient.get<Blob>(`/campaigns/${id}/recipients/${recipientId}/invoice`, { responseType: 'blob', headers: { Accept: 'application/pdf' } })).data }
    catch (error) {
      const data = (error as { response?: { data?: unknown } }).response?.data
      if (data instanceof Blob) { try { (error as { response: { data: unknown } }).response.data = JSON.parse(await data.text()) } catch { /* keep the generic message */ } }
      throw error
    }
  },
  history: async (id: string) => (await apiClient.get<{ items: CampaignEvent[] }>(`/campaigns/${id}/history`)).data.items,
}
