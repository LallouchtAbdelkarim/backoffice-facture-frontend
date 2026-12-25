import { apiClient } from './client'
import type { EmailTrackingList, SendStatus, SmsTrackingFilters } from './types'

export type EmailParams = { page: number; search?: string; status?: SendStatus; campaignId?: string; from?: string; to?: string }
export const EMAIL_PAGE_SIZE = 20

export const emailsApi = {
  list: async (params: EmailParams) => (await apiClient.get<EmailTrackingList>('/emails', { params: { ...params, limit: EMAIL_PAGE_SIZE } })).data,
  filters: async () => (await apiClient.get<SmsTrackingFilters>('/emails/filters')).data,
}
