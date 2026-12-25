import { campaignsApi } from '../../services/api/campaigns'

/** Opens the invoice PDF of a campaign recipient in a new tab. The tab is opened first so the browser does not block it; throws the API error. */
export async function openRecipientInvoice(campaignId: string, recipientId: string) {
  const tab = window.open('', '_blank')
  try {
    const url = URL.createObjectURL(await campaignsApi.invoicePdf(campaignId, recipientId))
    if (tab) tab.location.href = url; else window.location.href = url
    setTimeout(() => URL.revokeObjectURL(url), 5 * 60_000)
  } catch (error) { tab?.close(); throw error }
}
