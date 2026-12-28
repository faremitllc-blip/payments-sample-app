import { dbRequest, getWalletRow } from './db'
import { shortCode } from './security'

const q = encodeURIComponent

/**
 * Payment requests: a short link and QR code that ask for USDC.
 * The public page shows the amount, the note and where to pay; it never shows an email or user id.
 */
export interface RequestRow {
  id: string
  code: string
  user_id: string
  amount: number | null
  note: string | null
  status: 'open' | 'paid' | 'cancelled'
  created_at: string
  paid_at: string | null
  fiat_currency?: string | null
  fiat_amount?: number | null
  bank_currency?: string | null
}

export interface RequestFiat { currency: string; amount: number }

export async function createRequest(userId: string, amount: number | null, note: string | null, fiat?: RequestFiat | null, bankCurrency?: 'USD' | 'EUR' | null): Promise<RequestRow> {
  let withFiat = !!fiat
  for (let i = 0; i < 4; i++) {
    try {
      const rows = await dbRequest<RequestRow[]>('payment_requests?select=*', {
        method: 'POST',
        prefer: 'return=representation',
        body: { code: shortCode(8), user_id: userId, amount, note, ...(withFiat && fiat ? { fiat_currency: fiat.currency, fiat_amount: fiat.amount } : {}), ...(bankCurrency ? { bank_currency: bankCurrency } : {}) },
      })
      return rows[0]
    } catch (err: any) {
      // A repeated code is vanishingly rare; try again with a new one.
      if (err?.data?.missingTable) throw err
      // The bank-transfer column comes from add-v172.sql. Do not quietly drop a bank option.
      if (bankCurrency) {
        throw createError({ statusCode: 503, statusMessage: 'Bank-transfer requests are not ready yet. Run add-v172.sql in Supabase, then try again.' })
      }
      // The local-currency columns come from add-v168.sql. Without them, still make the request.
      if (withFiat) {
        withFiat = false
        continue
      }
      if (i === 3) throw err
    }
  }
  throw createError({ statusCode: 500, statusMessage: 'Could not create the request' })
}

export async function listRequests(userId: string): Promise<RequestRow[]> {
  return await dbRequest<RequestRow[]>(`payment_requests?user_id=eq.${q(userId)}&select=*&order=created_at.desc&limit=50`)
}

export async function getRequestByCode(code: string): Promise<RequestRow | null> {
  if (!/^[A-Z0-9]{8}$/.test(code)) return null
  const rows = await dbRequest<RequestRow[]>(`payment_requests?code=eq.${q(code)}&select=*&limit=1`)
  return rows[0] || null
}

/** Marks a request paid when a Mondo send went to the requester's own wallet. Never throws. */
export async function markRequestPaid(code: string, to: string, amount: number): Promise<void> {
  try {
    const row = await getRequestByCode(code.toUpperCase())
    if (!row || row.status !== 'open') return
    const wallet = await getWalletRow(row.user_id)
    if (!wallet || wallet.address.toLowerCase() !== to.toLowerCase()) return
    if (row.amount !== null && amount + 0.000001 < Number(row.amount)) return
    await dbRequest(`payment_requests?id=eq.${q(row.id)}`, {
      method: 'PATCH',
      prefer: 'return=minimal',
      body: { status: 'paid', paid_at: new Date().toISOString() },
    })
  } catch (err: any) {
    console.warn('Could not mark request paid:', err?.message)
  }
}
