import { apiClient } from './client'
import type { EmailSettings, EmailSettingsInput, SmsSettings, SmsSettingsInput, TestResult } from './types'

export const settingsApi = {
  sms: async () => (await apiClient.get<SmsSettings>('/settings/sms')).data,
  saveSms: async (input: SmsSettingsInput) => (await apiClient.put<SmsSettings>('/settings/sms', input)).data,
  testSms: async (input: { phoneNumber: string; message: string }) => (await apiClient.post<TestResult>('/settings/sms/test', input)).data,
  email: async () => (await apiClient.get<EmailSettings>('/settings/email')).data,
  saveEmail: async (input: EmailSettingsInput) => (await apiClient.put<EmailSettings>('/settings/email', input)).data,
  testEmail: async (input: { to: string }) => (await apiClient.post<TestResult>('/settings/email/test', input)).data,
}
