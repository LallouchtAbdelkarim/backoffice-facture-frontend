import { apiClient } from './client'
import type { MessageTemplate, TemplateChannel, TemplateInput, UsageInfo } from './types'

export const templatesApi = {
  list: async (channel: TemplateChannel, params: { search?: string; usage?: string; isActive?: string }) => (await apiClient.get<{ items: MessageTemplate[] }>(`/templates/${channel}`, { params })).data.items,
  variables: async (channel: TemplateChannel) => (await apiClient.get<{ usages: UsageInfo[] }>(`/templates/${channel}/variables`)).data.usages,
  create: async (channel: TemplateChannel, input: TemplateInput) => (await apiClient.post<MessageTemplate>(`/templates/${channel}`, input)).data,
  update: async (channel: TemplateChannel, id: string, input: TemplateInput) => (await apiClient.put<MessageTemplate>(`/templates/${channel}/${id}`, input)).data,
  status: async (channel: TemplateChannel, id: string, isActive: boolean) => (await apiClient.patch<MessageTemplate>(`/templates/${channel}/${id}/status`, { isActive })).data,
}
