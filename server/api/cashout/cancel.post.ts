import { requireUser } from '../../utils/auth'
import { patchCashout } from '../../utils/cashout'
import { audit } from '../../utils/compliance'
import { dbRequest } from '../../utils/db'

// Asks for a refund of a cash-out that has not been collected. Your team sends the USDC back.
export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  const b = (await readBody<any>(event)) || {}
  const rows = await dbRequest<any[]>(
    `cashout_requests?id=eq.${encodeURIComponent(String(b.id || ''))}&user_id=eq.${encodeURIComponent(user.id)}&select=id,status,code`,
  )
  const r = rows[0]
  if (!r) throw createError({ statusCode: 404, statusMessage: 'Cash-out not found' })
  if (r.status !== 'ready') {
    throw createError({ statusCode: 400, statusMessage: 'Only a cash-out that is ready and not yet collected can be cancelled' })
  }
  await patchCashout(r.id, { status: 'cancel_requested' })
  await audit(user.id, 'cashout.cancel_requested', { subject: `cashout:${r.code}` })
  return { ok: true }
})
