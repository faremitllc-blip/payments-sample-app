import { rateLimit, requireUser } from '../../utils/auth'
import { audit } from '../../utils/compliance'
import { dbRequest } from '../../utils/db'

const q = encodeURIComponent

// Resetting the passkey with the help of guardians.
// start -> two guardians approve -> after the waiting time, complete removes the old passkeys.
// The wait gives the real owner time to notice and cancel.
export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  rateLimit(user.id, 'recovery', 10, 60_000)
  const b = (await readBody<any>(event)) || {}
  const action = String(b.action || '')
  const waitHours = Math.max(1, Number(process.env.RECOVERY_DELAY_HOURS) || 48)

  const active = await dbRequest<any[]>(`guardians?user_id=eq.${q(user.id)}&status=eq.active&select=id`)
  const open = (
    await dbRequest<any[]>(`recovery_requests?user_id=eq.${q(user.id)}&status=eq.open&select=*&order=created_at.desc&limit=1`)
  )[0]

  if (action === 'start') {
    if (active.length < 2) {
      throw createError({ statusCode: 400, statusMessage: 'You need at least 2 guardians who have accepted before you can use recovery.' })
    }
    if (open) throw createError({ statusCode: 400, statusMessage: 'A recovery is already in progress.' })
    await dbRequest('recovery_requests', {
      method: 'POST',
      prefer: 'return=minimal',
      body: { user_id: user.id, not_before: new Date(Date.now() + waitHours * 3_600_000).toISOString() },
    })
    await audit(user.id, 'security.recovery_started', { detail: { waitHours } })
    return { ok: true }
  }

  if (!open) throw createError({ statusCode: 404, statusMessage: 'There is no recovery in progress.' })

  if (action === 'cancel') {
    await dbRequest(`recovery_requests?id=eq.${q(open.id)}`, { method: 'PATCH', prefer: 'return=minimal', body: { status: 'cancelled' } })
    await audit(user.id, 'security.recovery_cancelled', {})
    return { ok: true }
  }

  if (action === 'complete') {
    const needed = Math.min(2, active.length)
    const approvals = await dbRequest<any[]>(`recovery_approvals?request_id=eq.${q(open.id)}&select=guardian_id`)
    const valid = approvals.filter((a) => active.some((g) => g.id === a.guardian_id)).length
    if (valid < needed) {
      throw createError({ statusCode: 400, statusMessage: `Waiting for guardians: ${valid} of ${needed} have approved.` })
    }
    if (new Date(open.not_before).getTime() > Date.now()) {
      throw createError({ statusCode: 400, statusMessage: 'The waiting time is not over yet.' })
    }
    await dbRequest(`passkeys?user_id=eq.${q(user.id)}`, { method: 'DELETE', prefer: 'return=minimal' })
    await dbRequest(`recovery_requests?id=eq.${q(open.id)}`, { method: 'PATCH', prefer: 'return=minimal', body: { status: 'done' } })
    await audit(user.id, 'security.recovery_completed', {})
    return { ok: true }
  }

  throw createError({ statusCode: 400, statusMessage: 'Unknown request' })
})
