import { timingSafeEqual } from 'node:crypto'
import type { H3Event } from 'h3'
import { cashoutFee } from '../../utils/cashoutRules'
import { dbRequest } from './db'

export function cashoutConfig() {
  const num = (name: string, fallback: number) => {
    const v = Number(process.env[name])
    return Number.isFinite(v) && v >= 0 && process.env[name] !== undefined && process.env[name] !== '' ? v : fallback
  }
  const treasury = String(process.env.CASHOUT_TREASURY_ADDRESS || '').trim()
  return {
    // A Mondo-controlled Circle wallet at the treasury address. It lets a receiver add a pickup to their account instantly.
    treasuryWalletId: /^[0-9a-f-]{36}$/i.test(String(process.env.CASHOUT_TREASURY_WALLET_ID || '').trim()) ? String(process.env.CASHOUT_TREASURY_WALLET_ID).trim() : '',
    claimUnverifiedMax: num('CLAIM_UNVERIFIED_MAX_USDC', 25),
    treasury: /^0x[a-fA-F0-9]{40}$/.test(treasury) ? treasury : '',
    min: num('CASHOUT_MIN_USDC', 5),
    max: num('CASHOUT_MAX_USDC', 500),
    feePercent: num('CASHOUT_FEE_PERCENT', 0),
    feeMin: num('CASHOUT_FEE_MIN_USDC', 0),
  }
}

export function feeFor(amount: number): number {
  const c = cashoutConfig()
  return cashoutFee(amount, c.feePercent, c.feeMin)
}

/** Only counter staff and your team know this key. It is set in Vercel, never in code. */
export function requireOps(event: H3Event): void {
  const key = String(process.env.CASHOUT_OPS_KEY || '')
  const given = String(getHeader(event, 'x-ops-key') || '')
  const a = Buffer.from(key)
  const b = Buffer.from(given)
  if (key.length < 16 || a.length !== b.length || !timingSafeEqual(a, b)) {
    throw createError({ statusCode: 401, statusMessage: 'Not allowed' })
  }
}

export interface CashoutRow {
  id: string
  code: string
  user_id: string
  request_id: string
  amount: number
  fee: number
  payout_usd: number
  currency: string
  partner: string
  country: string
  city: string | null
  payee_name: string
  payee_phone: string | null
  account_only?: boolean
  status: string
  transfer_id: string | null
  paid_at: string | null
  paid_by: string | null
  created_at: string
}

export async function patchCashout(id: string, patch: Record<string, unknown>) {
  await dbRequest(`cashout_requests?id=eq.${encodeURIComponent(id)}`, { method: 'PATCH', prefer: 'return=minimal', body: patch })
}
