/**
 * Pure rules for paying out USDC to a bank account (Bridge). Nothing here
 * touches the network, so it is shared by the page and the server and can be
 * tested on its own.
 */

export type PayoutCurrency = 'usd' | 'eur'
export type PayoutRail = 'ach' | 'wire' | 'sepa'

export const PAYOUT_RAILS: Record<PayoutCurrency, { id: PayoutRail; name: string; note: string }[]> = {
  usd: [
    { id: 'ach', name: 'ACH', note: 'Usually 1 to 3 business days' },
    { id: 'wire', name: 'Wire', note: 'Usually the same business day' },
  ],
  eur: [{ id: 'sepa', name: 'SEPA', note: 'Usually within 1 business day' }],
}

export function railAllowed(currency: string, rail: string): boolean {
  return (PAYOUT_RAILS[currency as PayoutCurrency] || []).some((r) => r.id === rail)
}

/** Countries a euro (SEPA) account can be in, with the 3-letter codes Bridge wants. */
export const SEPA_COUNTRIES: { code: string; name: string }[] = [
  { code: 'AUT', name: 'Austria' }, { code: 'BEL', name: 'Belgium' }, { code: 'BGR', name: 'Bulgaria' },
  { code: 'HRV', name: 'Croatia' }, { code: 'CYP', name: 'Cyprus' }, { code: 'EST', name: 'Estonia' },
  { code: 'FIN', name: 'Finland' }, { code: 'FRA', name: 'France' }, { code: 'DEU', name: 'Germany' },
  { code: 'GRC', name: 'Greece' }, { code: 'IRL', name: 'Ireland' }, { code: 'ITA', name: 'Italy' },
  { code: 'LVA', name: 'Latvia' }, { code: 'LTU', name: 'Lithuania' }, { code: 'LUX', name: 'Luxembourg' },
  { code: 'MLT', name: 'Malta' }, { code: 'NLD', name: 'Netherlands' }, { code: 'PRT', name: 'Portugal' },
  { code: 'SVK', name: 'Slovakia' }, { code: 'SVN', name: 'Slovenia' }, { code: 'ESP', name: 'Spain' },
]

export const digits = (s: unknown) => String(s ?? '').replace(/\D/g, '')

/** US routing numbers carry a checksum (3,7,1 weights, total divisible by 10). */
export function validRoutingNumber(value: unknown): boolean {
  const d = digits(value)
  if (d.length !== 9 || String(value).replace(/\s/g, '') !== d) return false
  const w = [3, 7, 1, 3, 7, 1, 3, 7, 1]
  return d.split('').reduce((n, c, i) => n + Number(c) * w[i], 0) % 10 === 0
}

export function validUsAccountNumber(value: unknown): boolean {
  const s = String(value ?? '').trim()
  return /^\d{4,17}$/.test(s)
}

export const cleanIban = (v: unknown) => String(v ?? '').replace(/\s+/g, '').toUpperCase()

/** IBAN check: right shape and the mod-97 test. */
export function validIban(value: unknown): boolean {
  const s = cleanIban(value)
  if (!/^[A-Z]{2}\d{2}[A-Z0-9]{10,30}$/.test(s)) return false
  const moved = s.slice(4) + s.slice(0, 4)
  let rem = 0
  for (const ch of moved) {
    const part = /[A-Z]/.test(ch) ? String(ch.charCodeAt(0) - 55) : ch
    for (const d of part) rem = (rem * 10 + Number(d)) % 97
  }
  return rem === 1
}

export function validBic(value: unknown): boolean {
  return /^[A-Za-z]{4}[A-Za-z]{2}[A-Za-z0-9]{2}([A-Za-z0-9]{3})?$/.test(String(value ?? '').trim())
}

export const maskLast4 = (v: string) => (v.length >= 4 ? v.slice(-4) : v)

export const PAYOUT_STATE_LABEL: Record<string, string> = {
  created: 'Starting',
  awaiting_funds: 'Waiting for your USDC',
  in_review: 'Being checked',
  funds_received: 'USDC received',
  payment_submitted: 'Sent to the bank',
  payment_processed: 'Paid',
  undeliverable: 'Bank could not accept it',
  returned: 'Returned',
  refunded: 'Refunded',
  canceled: 'Canceled',
  error: 'Failed',
  failed: 'Failed',
}

export const PAYOUT_FINAL = ['payment_processed', 'undeliverable', 'returned', 'refunded', 'canceled', 'error', 'failed']
export const isFinalPayout = (s: string) => PAYOUT_FINAL.includes(s)
