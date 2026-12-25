import type { Tone } from '../../components/ui'
import type { Campaign, CampaignCriteria, CampaignStatusCode, PreparationStatus, RecipientStatus, SendStatus } from '../../services/api/types'

export const statusLabels: Record<CampaignStatusCode, [label: string, tone: Tone]> = {
  created: ['Créée', 'gray'], validated: ['Validée', 'blue'], scheduled: ['Programmée', 'amber'], running: ['En cours', 'blue'],
  paused: ['En pause', 'amber'], completed: ['Terminée', 'green'], failed: ['Échec', 'red'], cancelled: ['Annulée', 'gray'],
}
export const preparationLabels: Record<PreparationStatus, [label: string, tone: Tone]> = {
  en_attente: ['En attente', 'gray'], en_cours: ['En cours', 'blue'], terminee: ['Terminée', 'green'], echec: ['Échec', 'red'],
}
export const recipientStatusLabels: Record<RecipientStatus, [label: string, tone: Tone]> = { pret: ['Prêt', 'green'], anomalie: ['Anomalie', 'amber'], exclu: ['Exclu', 'gray'] }
export const sendStatusLabels: Record<SendStatus, [label: string, tone: Tone]> = { en_attente: ['En attente', 'gray'], sans_sms: ['E-mail seulement', 'blue'], en_cours: ['En cours', 'blue'], accepte: ['Accepté', 'green'], echoue: ['Échoué', 'red'], inconnu: ['Résultat inconnu', 'amber'] }
export const reasonLabels: Record<string, string> = {
  telephone_absent: 'Téléphone absent', telephone_invalide: 'Téléphone invalide', telephone_fixe: 'Numéro fixe (pas de SMS)', client_introuvable: 'Client introuvable',
  contact_non_autorise: 'Contact non autorisé', litige: 'Facture en litige', facture_annulee: 'Facture annulée', client_inactif: 'Client inactif', sms_impossible: 'E-mail seulement (pas de SMS)', email_absent: 'E-mail absent', email_invalide: 'E-mail invalide',
}
export const reasonLabel = (reason: string | null) => reason ? reasonLabels[reason] ?? reason : '—'

const day = (value: string) => new Date(`${value}T00:00:00`).toLocaleDateString('fr-FR')
export function criteriaParts(criteria: CampaignCriteria): string[] {
  const parts: string[] = []
  if (criteria.dateFrom && criteria.dateTo) parts.push(`Du ${day(criteria.dateFrom)} au ${day(criteria.dateTo)}`)
  if (criteria.batch) parts.push(`Lot ${criteria.batch}`)
  if (criteria.communes.length) parts.push(criteria.communes.length === 1 ? `Commune ${criteria.communes[0]}` : `${criteria.communes.length} communes`)
  return parts.length ? parts : ['—']
}
export const preparationPercent = (campaign: Campaign) => campaign.preparation.total ? Math.min(100, Math.round(campaign.preparation.processed / campaign.preparation.total * 100)) : campaign.preparation.status === 'terminee' ? 100 : 0
export const isPreparing = (campaign: Campaign) => campaign.status === 'created' && (campaign.preparation.status === 'en_cours' || campaign.preparation.status === 'en_attente')
/** Polling is needed while the preparation or the sending is moving. */
export const isMoving = (campaign: Campaign) => isPreparing(campaign) || campaign.status === 'running'
