import { rateLimit, requireUser } from '../../utils/auth'
import { pendingRequests } from '../../utils/social'

export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  rateLimit(user.id, 'social-read', 60, 60_000)
  return { requests: await pendingRequests(user.id) }
})
