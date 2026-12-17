import { apiClient } from './client'
import type { Dashboard } from './types'

export const dashboardApi = { get: async () => (await apiClient.get<Dashboard>('/dashboard')).data }
