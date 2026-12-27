import { requireUser } from '../../utils/auth'
import { dbRequest } from '../../utils/db'

export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  try {
    const rows = await dbRequest<any[]>(`cashout_requests?user_id=eq.${encodeURIComponent(user.id)}&select=*&order=created_at.desc&limit=30`)
    return {
      setup: false,
      cashouts: rows.map((r) => ({
        id: r.id, code: r.code, amount: Number(r.amount), fee: Number(r.fee), payoutUsd: Number(r.payout_usd),
        currency: r.currency, partner: r.partner, country: r.country, city: r.city, payeeName: r.payee_name, payeePhone: r.payee_phone || '', accountOnly: !!r.account_only,
        status: r.status, createdAt: r.created_at,
      })),
    }
  } catch (err: any) {
    if (err?.data?.missingTable) return { setup: true, cashouts: [] }
    throw err
  }
})
