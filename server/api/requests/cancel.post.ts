import { requireUser } from '../../utils/auth'
import { dbRequest } from '../../utils/db'

export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  const b = (await readBody<any>(event)) || {}
  const id = encodeURIComponent(String(b.id || ''))
  await dbRequest(`payment_requests?id=eq.${id}&user_id=eq.${encodeURIComponent(user.id)}&status=eq.open`, {
    method: 'PATCH',
    prefer: 'return=minimal',
    body: { status: 'cancelled' },
  })
  return { ok: true }
})
