import { dbRequest } from './db'

export interface PayeeRow {
  id: string
  user_id: string
  label: string
  currency: 'usd' | 'eur'
  bridge_external_id: string
  bank_name: string | null
  last4: string
  owner_name: string
  created_at: string
}

export interface PayoutRow {
  id: string
  user_id: string
  request_id: string
  payee_id: string | null
  payee_label: string
  last4: string
  amount: number | string
  currency: string
  rail: string
  bridge_transfer_id: string | null
  circle_transfer_id: string | null
  status: string
  created_at: string
}

const num = (v: unknown, d: number) => {
  const n = Number(v)
  return Number.isFinite(n) && n > 0 ? n : d
}

/** Small limits at first. Raise them in Vercel when you are comfortable. */
export function payoutConfig() {
  return {
    min: num(process.env.BANK_PAYOUT_MIN_USDC, 10),
    max: num(process.env.BANK_PAYOUT_MAX_USDC, 250),
  }
}

export const q = encodeURIComponent

export const payeeView = (p: PayeeRow) => ({
  id: p.id, label: p.label, currency: p.currency, bankName: p.bank_name || '', last4: p.last4, ownerName: p.owner_name,
})

export const payoutView = (r: PayoutRow) => ({
  id: r.id, payee: r.payee_label, last4: r.last4, amount: Number(r.amount), currency: r.currency, rail: r.rail,
  status: r.status, createdAt: r.created_at,
})

export async function patchPayout(id: string, patch: Record<string, unknown>) {
  await dbRequest(`bank_payouts?id=eq.${q(id)}`, { method: 'PATCH', body: patch })
}
