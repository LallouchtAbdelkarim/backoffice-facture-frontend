import { apiClient } from './client'
import type { SendStatus, SmsTrackingFilters, SmsTrackingList } from './types'

export type SmsParams = { page: number; search?: string; status?: SendStatus; campaignId?: string; from?: string; to?: string }
export const SMS_PAGE_SIZE = 20

export const smsApi = {
  list: async (params: SmsParams) => (await apiClient.get<SmsTrackingList>('/sms', { params: { ...params, limit: SMS_PAGE_SIZE } })).data,
  filters: async () => (await apiClient.get<SmsTrackingFilters>('/sms/filters')).data,
}
