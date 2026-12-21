import { requireUser } from '../../utils/auth'
import { listRequests } from '../../utils/requests'

export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  try {
    const rows = await listRequests(user.id)
    return { setup: false, requests: rows.map((r) => ({ id: r.id, code: r.code, amount: r.amount, note: r.note, status: r.status, createdAt: r.created_at })) }
  } catch (err: any) {
    if (err?.data?.missingTable) return { setup: true, requests: [] }
    throw err
  }
})
