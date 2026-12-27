/** Shared by the cash-out page and the server. */

export const CASHOUT_PARTNERS = [
  { id: 'dmt', name: 'Dahabshiil Money Transfer (DMT)', short: 'DMT' },
  { id: 'dbi', name: 'Dahabshiil Bank International (DBI)', short: 'DBI' },
  { id: 'eab', name: 'East Africa Bank', short: 'East Africa Bank' },
] as const

export type PartnerId = (typeof CASHOUT_PARTNERS)[number]['id']

export function partnerName(id: string): string {
  return CASHOUT_PARTNERS.find((p) => p.id === id)?.name || id
}

export const CASHOUT_STATUS_LABEL: Record<string, string> = {
  pending: 'Preparing',
  ready: 'Ready to collect',
  paid: 'Collected',
  cancel_requested: 'Cancellation requested',
  refunded: 'Refunded',
  failed: 'Failed',
  claiming: 'Adding to account',
  claimed: 'Added to a Mondo account',
}

/** 8 letters and numbers shown as MD7K-3QX9. */
export function showCode(code: string): string {
  return code.length === 8 ? `${code.slice(0, 4)}-${code.slice(4)}` : code
}

export function cashoutFee(amount: number, percent: number, minimum: number): number {
  const fee = Math.max(minimum, (amount * percent) / 100)
  return Math.round(fee * 100) / 100
}
