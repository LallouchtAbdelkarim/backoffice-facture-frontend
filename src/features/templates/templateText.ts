import type { VariableInfo } from '../../services/api/types'

const PLACEHOLDER = /\{\{\s*([A-Za-z0-9_]*)\s*\}\}/g

export function usedVariables(text: string): string[] {
  return [...new Set([...text.matchAll(PLACEHOLDER)].map(match => match[1]))]
}

/** Replaces known placeholders with their example value. Unknown ones are left as written. */
export function renderPreview(text: string, variables: VariableInfo[], escape = false): string {
  const examples = new Map(variables.map(variable => [variable.name, variable.example]))
  return text.replace(PLACEHOLDER, (whole, name: string) => { const value = examples.get(name); return value === undefined ? whole : escape ? escapeHtml(value) : value })
}

const escapeHtml = (value: string) => value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

/** An e-mail body is sent as HTML as soon as it contains an HTML tag (same rule as the server). */
export const isHtml = (body: string) => /<\s*\/?\s*(html|body|p|div|br|table|tr|td|a|b|i|u|strong|em|h[1-6]|span|ul|ol|li|img|hr|style)\b/i.test(body)

const GSM_BASIC = new Set([...'@£$¥èéùìòÇ\nØø\rÅåΔ_ΦΓΛΩΠΨΣΘΞ\u001bÆæßÉ !"#¤%&\'()*+,-./0123456789:;<=>?¡ABCDEFGHIJKLMNOPQRSTUVWXYZÄÖÑÜ§¿abcdefghijklmnopqrstuvwxyzäöñüà'])
const GSM_EXTENDED = new Set([...'^{}\\[~]|€'])

/** Length and segment count of an SMS: GSM-7 when every character fits, otherwise UCS-2 (accents such as "ê" or Arabic). */
export function smsStats(text: string) {
  let units = 0
  let gsm = true
  for (const char of text) {
    if (GSM_BASIC.has(char)) units += 1
    else if (GSM_EXTENDED.has(char)) units += 2
    else { gsm = false; break }
  }
  if (!gsm) units = [...text].reduce((sum, char) => sum + (char.codePointAt(0)! > 0xffff ? 2 : 1), 0)
  const single = gsm ? 160 : 70
  const multi = gsm ? 153 : 67
  const segments = units === 0 ? 0 : units <= single ? 1 : Math.ceil(units / multi)
  return { encoding: gsm ? 'GSM-7' : 'Unicode (UCS-2)', units, segments, perSegment: segments > 1 ? multi : single }
}
