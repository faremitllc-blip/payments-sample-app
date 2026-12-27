import { rateLimit } from '../../utils/auth'
import { cashoutConfig } from '../../utils/cashout'
import { dbRequest } from '../../utils/db'

// Public: what the person receiving a cash pickup sees when they open the link they were sent.
// It needs the secret code. It shows the amount, where to collect and whose ID to bring.
// It never shows the sender's email, wallet, balance or the receiver's phone number.
export default defineEventHandler(async (event) => {
  const ip = getRequestIP(event, { xForwardedFor: true }) || 'unknown'
  rateLimit(ip, 'pickup', 30, 60_000)
  const code = String(getQuery(event).code || '').toUpperCase().replace(/[^A-Z0-9]/g, '')
  const gone = () => createError({ statusCode: 404, statusMessage: 'This pickup link is not available' })
  if (!/^[A-Z0-9]{8}$/.test(code)) throw gone()
  let row: any
  try {
    row = (await dbRequest<any[]>(`cashout_requests?code=eq.${encodeURIComponent(code)}&select=*&limit=1`))[0]
  } catch (err: any) {
    if (err?.data?.missingTable) throw gone()
    throw err
  }
  if (!row || row.status === 'pending' || row.status === 'failed') throw gone()

  let from = ''
  try {
    const s = await dbRequest<any[]>(`social_settings?user_id=eq.${encodeURIComponent(row.user_id)}&select=display_name,onboarded&limit=1`)
    if (s[0]?.onboarded && s[0].display_name) from = String(s[0].display_name)
  } catch { /* the feed tables are optional */ }

  return {
    code: row.code,
    from,
    payoutUsd: Number(row.payout_usd),
    currency: row.currency,
    partner: row.partner,
    country: row.country,
    city: row.city,
    payeeName: row.payee_name,
    // The counter treats a cancelled or refunded code as unusable, so the page says so too.
    walletClaim: !!cashoutConfig().treasuryWalletId && !!cashoutConfig().treasury,
    status: row.status === 'claiming' ? 'claimed' : row.status === 'cancel_requested' ? 'cancelled' : row.status === 'refunded' ? 'cancelled' : row.status,
  }
})
