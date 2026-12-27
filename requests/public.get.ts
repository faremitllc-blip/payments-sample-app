import { dbRequest, getWalletRow } from '../../utils/db'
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
  return {
    code: row.code,
    name,
    amount: row.amount,
    note: row.note,
    fiatCurrency: row.fiat_currency ?? null,
    fiatAmount: row.fiat_amount ?? null,
    status: row.status,
    address: wallet?.address || null,
    blockchain: wallet?.blockchain || null,
  }
})
