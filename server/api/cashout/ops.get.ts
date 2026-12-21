import { rateLimit } from '../../utils/auth'
import { requireOps } from '../../utils/cashout'
import { dbRequest } from '../../utils/db'

// For counter staff and your team: look up a code, or list what needs action.
export default defineEventHandler(async (event) => {
  requireOps(event)
  rateLimit('ops', 'ops', 60, 60_000)
  const query = getQuery(event)
  const code = String(query.code || '').toUpperCase().replace(/[^A-Z0-9]/g, '')
  const path = code
    ? `cashout_requests?code=eq.${encodeURIComponent(code)}&select=*`
    : `cashout_requests?status=in.(ready,cancel_requested)&select=*&order=created_at.asc&limit=100`
  const rows = await dbRequest<any[]>(path)
  return { cashouts: rows.map((r) => ({ ...r, user_id: undefined })) }
})
