import { rateLimit } from '../../utils/auth'
import { patchCashout, requireOps } from '../../utils/cashout'
import { audit } from '../../utils/compliance'
import { dbRequest } from '../../utils/db'

// Counter staff mark a code as paid. Your team marks a cancellation as refunded after sending the USDC back.
export default defineEventHandler(async (event) => {
  requireOps(event)
  rateLimit('ops', 'ops', 60, 60_000)
  const b = (await readBody<any>(event)) || {}
  const code = String(b.code || '').toUpperCase().replace(/[^A-Z0-9]/g, '')
  const action = String(b.action || '')
  const by = typeof b.by === 'string' ? b.by.trim().slice(0, 60) : ''
  const rows = await dbRequest<any[]>(`cashout_requests?code=eq.${encodeURIComponent(code)}&select=*&limit=1`)
  const r = rows[0]
  if (!r) throw createError({ statusCode: 404, statusMessage: 'Code not found' })

  if (action === 'paid') {
    if (r.account_only) throw createError({ statusCode: 400, statusMessage: 'This is an invite to a Mondo account. It cannot be paid out as cash.' })
    if (r.status !== 'ready') throw createError({ statusCode: 400, statusMessage: `This code is ${r.status}, so it cannot be paid` })
    if (!by) throw createError({ statusCode: 400, statusMessage: 'Enter the name of the person paying out' })
    await patchCashout(r.id, { status: 'paid', paid_at: new Date().toISOString(), paid_by: by })
    await audit(r.user_id, 'cashout.paid', { subject: `cashout:${code}`, amount: Number(r.amount), detail: { by } })
    return { ok: true }
  }
  if (action === 'refunded') {
    if (!['cancel_requested', 'failed', 'ready'].includes(r.status)) {
      throw createError({ statusCode: 400, statusMessage: `This code is ${r.status}, so it cannot be refunded` })
    }
    await patchCashout(r.id, { status: 'refunded' })
    await audit(r.user_id, 'cashout.refunded', { subject: `cashout:${code}`, amount: Number(r.amount), detail: { by } })
    return { ok: true }
  }
  throw createError({ statusCode: 400, statusMessage: 'Unknown action' })
})
