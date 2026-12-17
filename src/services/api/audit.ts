import { apiClient } from './client'
import type { AuditFilters, AuditList } from './types'

export type AuditParams = { page: number; search?: string; action?: string; actorId?: string; from?: string; to?: string }
export const AUDIT_PAGE_SIZE = 20

export const auditApi = {
  list: async (params: AuditParams) => (await apiClient.get<AuditList>('/audit', { params: { ...params, limit: AUDIT_PAGE_SIZE } })).data,
  /** Every event matching the filters, 100 per request, up to `max`. */
  all: async (params: Omit<AuditParams, 'page'>, max = 5000) => {
    const items: AuditList['items'] = []
    for (let page = 1; items.length < max; page++) {
      const data = (await apiClient.get<AuditList>('/audit', { params: { ...params, page, limit: 100 } })).data
      items.push(...data.items)
      if (page >= data.pagination.pages) break
    }
    return items.slice(0, max)
  },
  filters: async () => (await apiClient.get<AuditFilters>('/audit/filters')).data,
}
