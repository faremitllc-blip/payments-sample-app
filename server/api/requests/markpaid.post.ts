import { requireUser } from '../../utils/auth'
import { dbRequest } from '../../utils/db'

// For requests paid by bank transfer: the requester confirms the money arrived in their account.
// (USDC requests close by themselves when the money lands in the wallet.)
export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  const b = (await readBody<any>(event)) || {}
  const id = encodeURIComponent(String(b.id || ''))
  const own = `payment_requests?id=eq.${id}&user_id=eq.${encodeURIComponent(user.id)}&status=eq.open`
  const row = (await dbRequest<any[]>(`${own}&select=id,bank_currency&limit=1`))[0]
  if (!row || !row.bank_currency) {
    throw createError({ statusCode: 400, statusMessage: 'Only an open bank-transfer request can be marked paid' })
  }
  await dbRequest(own, { method: 'PATCH', prefer: 'return=minimal', body: { status: 'paid', paid_at: new Date().toISOString() } })
  return { ok: true }
})
