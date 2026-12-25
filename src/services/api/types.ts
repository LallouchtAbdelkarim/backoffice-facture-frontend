export type Agent = {
  id: string; firstName: string; lastName: string; email: string; phoneNumber: string | null;
  matricule: string | null; isActive: boolean;
  profil: { id: string; code: string; name: string } | null;
  permissions: string[]; createdAt: string; updatedAt: string; lastLoginAt: string | null;
}
export type PermissionItem = { id: string; code: string; libelle: string; categorie: string; description: string | null }
export type Profile = { id: string; code: string; name: string; description: string | null; isSystem: boolean; userCount?: number; permissions: PermissionItem[]; createdAt: string; updatedAt: string }
export type ProfileInput = { name: string; description: string | null }
export type Session = { accessToken: string; expiresIn: number; user: Agent }
/** Réponse 202 de la connexion : le second facteur reste à faire chez MFA (aucune session ouverte). */
export type MfaStep = { mfaRequired: true; redirectUrl: string; expiresIn: number }
export type AgentInput = { firstName: string; lastName: string; email: string; phoneNumber: string | null; matricule: string | null }
export type AgentList = { items: Agent[]; pagination: { page: number; limit: number; total: number; pages: number } }
export type AuditEntry = {
  id: string; action: string; actor: { id: string; name: string; email: string } | null
  objectType: string | null; objectId: string | null; objectLabel: string | null
  details: Record<string, unknown>; ip: string | null; createdAt: string
}
export type AuditList = { items: AuditEntry[]; pagination: { page: number; limit: number; total: number; pages: number } }
export type AuditFilters = { actions: string[]; actors: { id: string; name: string; email: string }[] }
export type LastTest = { at: string; success: boolean | null; message: string | null }
type SettingsBase = { configured: boolean; name: string; isActive: boolean; lastTest: LastTest | null; updatedAt: string | null; timeout: number }
export type SmsSettings = SettingsBase & { url: string; port: number | null; httpMethod: 'POST' | 'PUT'; format: 'json' | 'form'; senderId: string | null; retries: number; rateLimit: number | null; hasApiKey: boolean; hasApiSecret: boolean }
export type SmsSettingsInput = Omit<SmsSettings, 'configured' | 'lastTest' | 'updatedAt' | 'hasApiKey' | 'hasApiSecret'> & { apiKey: string; apiSecret: string }
export type EmailSettings = SettingsBase & { host: string; port: number; security: 'none' | 'starttls' | 'ssl'; username: string | null; fromEmail: string; fromName: string | null; replyTo: string | null; hasPassword: boolean }
export type EmailSettingsInput = Omit<EmailSettings, 'configured' | 'lastTest' | 'updatedAt' | 'hasPassword'> & { password: string }
export type TestResult = { success: boolean; message: string; at: string }
export type TemplateChannel = 'sms' | 'email'
export type TemplateUsage = 'notification_facture' | 'verification'
export type MessageTemplate = { id: string; channel: TemplateChannel; name: string; usage: TemplateUsage; subject: string | null; body: string; isActive: boolean; variables: string[]; createdAt: string; updatedAt: string }
export type TemplateInput = { name: string; usage: TemplateUsage; subject: string | null; body: string; isActive: boolean }
export type VariableInfo = { name: string; label: string; example: string }
export type UsageInfo = { code: TemplateUsage; label: string; required: string[]; variables: VariableInfo[] }
export type CampaignStatusCode = 'created' | 'validated' | 'scheduled' | 'running' | 'paused' | 'completed' | 'failed' | 'cancelled'
export type PreparationStatus = 'en_attente' | 'en_cours' | 'terminee' | 'echec'
export type CampaignCriteria = { dateFrom: string | null; dateTo: string | null; batch: string | null; communes: string[] }
export type Campaign = {
  id: string; reference: string; name: string; description: string | null; status: CampaignStatusCode; criteria: CampaignCriteria
  template: { id: string; name: string; isActive: boolean } | null; scheduledAt: string | null; validationDefinitive: boolean; sendSms: boolean; sendEmail: boolean; emailTemplate: { id: string; name: string; isActive: boolean } | null
  creator: { id: string; name: string } | null; validator: { id: string; name: string } | null; validatedAt: string | null
  preparation: { status: PreparationStatus; processed: number; total: number; message: string | null; at: string | null }
  volumes: { ready: number; anomalies: number; excluded: number; total: number }
  breakdown: Record<string, number> | null
  sending: SendingCounts | null; startedAt: string | null; finishedAt: string | null
  allowed: { edit: boolean; prepare: boolean; validate: boolean; schedule: boolean; unschedule: boolean; execute: boolean; pause: boolean; resume: boolean; cancel: boolean }
  createdAt: string; updatedAt: string
}
export type ChannelCounts = { pending: number; inProgress: number; accepted: number; failed: number; unknown: number; total: number }
export type SendingCounts = ChannelCounts & { email: ChannelCounts | null }
export type SendStatus = 'en_attente' | 'en_cours' | 'accepte' | 'echoue' | 'inconnu' | 'sans_sms'
export type CampaignInput = { name: string; description: string | null; templateId: string | null; validationDefinitive: boolean; sendSms: boolean; sendEmail: boolean; emailTemplateId: string | null; criteria: CampaignCriteria }
export type CampaignList = { items: Campaign[]; counts: Record<CampaignStatusCode, number>; pagination: { page: number; limit: number; total: number; pages: number } }
export type RecipientStatus = 'pret' | 'anomalie' | 'exclu'
export type CampaignRecipient = { email: string | null; emailStatus: SendStatus | null; emailError: string | null; emailAttempts: number; id: string; contractNumber: string; clientNumber: string; clientName: string | null; invoiceNumber: string; invoiceDate: string; amount: number; balance: number; phone: string | null; status: RecipientStatus; reason: string | null; sendStatus: SendStatus | null; sendError: string | null; attempts: number; sentAt: string | null }
export type RecipientList = { items: CampaignRecipient[]; pagination: { page: number; limit: number; total: number; pages: number } }
export type CampaignEvent = { id: string; action: string; actor: string | null; details: Record<string, unknown>; createdAt: string }

export type SmsTrackingItem = { id: string; invoiceNumber: string; contractNumber: string; clientName: string | null; phone: string | null; campaign: { id: string; reference: string; name: string }; sendStatus: SendStatus; attempts: number; sentAt: string | null; simulated: boolean; providerReference: string | null; message: string | null }
export type SmsTrackingList = { items: SmsTrackingItem[]; counts: Record<SendStatus, number>; pagination: { page: number; limit: number; total: number; pages: number } }
export type EmailTrackingItem = { id: string; invoiceNumber: string; contractNumber: string; clientName: string | null; email: string | null; campaign: { id: string; reference: string; name: string }; sendStatus: SendStatus; attempts: number; sentAt: string | null; message: string | null }
export type EmailTrackingList = { items: EmailTrackingItem[]; counts: Record<SendStatus, number>; pagination: { page: number; limit: number; total: number; pages: number } }
export type SmsTrackingFilters = { campaigns: { id: string; reference: string; name: string }[] }

export type DashboardCampaign = { id: string; reference: string; name: string; status: CampaignStatusCode; scheduledAt: string | null }
export type Dashboard = {
  campaigns: { total: number; active: number; byStatus: Partial<Record<CampaignStatusCode, number>>; recent: DashboardCampaign[]; scheduled: DashboardCampaign[] }
  sms: { total: number; counts: Record<SendStatus, number>; attention: number; acceptanceRate: number }
  email: { total: number; counts: Record<SendStatus, number>; attention: number; acceptanceRate: number }
  emailTrend: { date: string; accepted: number; failed: number; pending: number }[]
  trend: { date: string; accepted: number; failed: number; pending: number }[]
  generatedAt: string
}
