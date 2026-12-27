import { rateLimit, requireUser } from '../../utils/auth'
import { audit } from '../../utils/compliance'
import { dbRequest } from '../../utils/db'

const q = encodeURIComponent

// Guardians: people who help you get back in if you lose your passkey.
// action: add, remove (the owner), accept (the guardian), approve (the guardian).
export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  rateLimit(user.id, 'guardians', 20, 60_000)
  const b = (await readBody<any>(event)) || {}
  const action = String(b.action || '')

  if (action === 'add') {
    const email = String(b.email || '').trim().toLowerCase()
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
      throw createError({ statusCode: 400, statusMessage: 'Enter your guardian’s email address' })
    }
    if (email === user.email.toLowerCase()) {
      throw createError({ statusCode: 400, statusMessage: 'You cannot be your own guardian' })
    }
    const mine = await dbRequest<any[]>(`guardians?user_id=eq.${q(user.id)}&select=id`)
    if (mine.length >= 5) {
      throw createError({ statusCode: 400, statusMessage: 'You can have up to 5 guardians' })
    }
    await dbRequest('guardians', {
      method: 'POST',
      prefer: 'return=minimal',
      body: { user_id: user.id, owner_email: user.email, email, label: typeof b.label === 'string' ? b.label.trim().slice(0, 40) || null : null },
    })
    await audit(user.id, 'security.guardian_added', {})
    return { ok: true }
  }

  if (action === 'remove') {
    await dbRequest(`guardians?id=eq.${q(String(b.id || ''))}&user_id=eq.${q(user.id)}`, { method: 'DELETE', prefer: 'return=minimal' })
    await audit(user.id, 'security.guardian_removed', {})
    return { ok: true }
  }

  // The invited person, signed in with the email that was named.
  if (action === 'accept') {
    const rows = await dbRequest<any[]>(`guardians?id=eq.${q(String(b.id || ''))}&email=eq.${q(user.email.toLowerCase())}&select=id,status`)
    if (!rows[0]) throw createError({ statusCode: 404, statusMessage: 'We could not find that invitation for your email' })
    await dbRequest(`guardians?id=eq.${q(rows[0].id)}`, {
      method: 'PATCH',
      prefer: 'return=minimal',
      body: { status: 'active', guardian_user_id: user.id },
    })
    return { ok: true }
  }

  if (action === 'approve') {
    const request = await dbRequest<any[]>(`recovery_requests?id=eq.${q(String(b.requestId || ''))}&status=eq.open&select=id,user_id`)
    if (!request[0]) throw createError({ statusCode: 404, statusMessage: 'That recovery request is no longer open' })
    const mine = await dbRequest<any[]>(
      `guardians?user_id=eq.${q(request[0].user_id)}&email=eq.${q(user.email.toLowerCase())}&status=eq.active&select=id`,
    )
    if (!mine[0]) throw createError({ statusCode: 403, statusMessage: 'You are not a guardian for this person' })
    await dbRequest('recovery_approvals?on_conflict=request_id,guardian_id', {
      method: 'POST',
      prefer: 'resolution=ignore-duplicates,return=minimal',
      body: { request_id: request[0].id, guardian_id: mine[0].id },
    })
    await audit(request[0].user_id, 'security.recovery_approved', { detail: { by: mine[0].id } })
    return { ok: true }
  }

  throw createError({ statusCode: 400, statusMessage: 'Unknown request' })
})
