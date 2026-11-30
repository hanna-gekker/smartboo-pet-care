// Money spent on a pet. US dollars only (the app is for the US): an amount in another currency is kept as the
// text Boo read, never turned into a number.

/** "$148.00", "US$ 1,240.50", "148 USD" → 148, 1240.5. Anything else (another currency, no number) → undefined. */
export function parseUsd(text: string | undefined): number | undefined {
  if (!text) return undefined
  if (/[€£¥₽₴]|\b(EUR|GBP|CAD|AUD|MXN|JPY)\b|\b(C|CA|A|AU|MX)\$/i.test(text)) return undefined
  const m = /\$\s?([\d,]+(?:\.\d{1,2})?)/.exec(text) ?? /([\d,]+(?:\.\d{1,2})?)\s?USD\b/i.exec(text)
  if (!m) return undefined
  const n = Number(m[1].replace(/,/g, ''))
  return Number.isFinite(n) && n > 0 ? n : undefined
}

/** 148 → "$148.00" */
export const formatUsd = (n: number) => n.toLocaleString('en-US', { style: 'currency', currency: 'USD' })

/** What was spent on a pet in a calendar year: invoices and expenses with an amount. */
export function spentInYear(records: { petId: string; date: string; amount?: number }[], petId: string, year: string): number {
  return records.reduce((sum, r) => (r.petId === petId && r.amount !== undefined && r.date.startsWith(year) ? sum + r.amount : sum), 0)
}
