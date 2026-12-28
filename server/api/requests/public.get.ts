import { depositRows } from '../../../utils/bank'
import { dbRequest, getWalletRow, listBankAccounts } from '../../utils/db'
import { getRequestByCode } from '../../utils/requests'

// Public: what someone sees when they open a payment request link.
// It shows where to pay, the amount and the note. No email, no user id, no balance.
export default defineEventHandler(async (event) => {
  const code = String(getQuery(event).code || '').toUpperCase()
  let row
  try {
    row = await getRequestByCode(code)
  } catch (err: any) {
    if (err?.data?.missingTable) throw createError({ statusCode: 404, statusMessage: 'This request link is not available' })
    throw err
  }
  if (!row || row.status === 'cancelled') {
    throw createError({ statusCode: 404, statusMessage: 'This request link is not available' })
  }
  const wallet = await getWalletRow(row.user_id)
  let name = 'A Mondo user'
  try {
    const s = await dbRequest<any[]>(`social_settings?user_id=eq.${encodeURIComponent(row.user_id)}&select=display_name,onboarded&limit=1`)
    if (s[0]?.onboarded && s[0].display_name) name = s[0].display_name
  } catch { /* the feed tables are optional */ }
  // Only when the requester chose to accept a bank transfer: their own deposit details for that currency.
  let bank: { currency: string; rows: { key: string; label: string; value: string; copyable: boolean }[]; amount: number | null } | null = null
  if (row.bank_currency && row.status === 'open') {
    try {
      const acct = (await listBankAccounts(row.user_id)).find((a) => String(a.currency).toUpperCase() === row.bank_currency)
      const rows = acct ? depositRows(acct.deposit_instructions as any) : []
      if (rows.length) {
        const due = row.fiat_currency === row.bank_currency ? Number(row.fiat_amount) : row.bank_currency === 'USD' && row.amount ? Number(row.amount) : null
        bank = { currency: row.bank_currency, rows, amount: due }
      }
    } catch { /* bank tables are optional */ }
  }
  return {
    code: row.code,
    name,
    amount: row.amount,
    note: row.note,
    fiatCurrency: row.fiat_currency ?? null,
    fiatAmount: row.fiat_amount ?? null,
    bank,
    status: row.status,
    address: wallet?.address || null,
    blockchain: wallet?.blockchain || null,
  }
})
