const labels: Record<string, string> = {
  'campaign.created': 'Campagne créée', 'campaign.updated': 'Campagne modifiée', 'campaign.prepared': 'Préparation relancée', 'campaign.validated': 'Campagne validée',
  'campaign.scheduled': 'Campagne programmée', 'campaign.unscheduled': 'Programmation retirée', 'campaign.executed': 'Envoi lancé', 'campaign.paused': 'Mise en pause',
  'campaign.resumed': 'Reprise de l’envoi', 'campaign.completed': 'Campagne terminée', 'campaign.cancelled': 'Campagne annulée', 'campaign.invoice_viewed': 'Facture consultée',
}
export const eventLabel = (action: string) => labels[action] ?? action
