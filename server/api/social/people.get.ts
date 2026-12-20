import { rateLimit, requireUser } from '../../utils/auth'
import { searchPeople } from '../../utils/social'

// Find people by the start of their handle. With no search, lists who I follow.
export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  rateLimit(user.id, 'social-people', 30, 60_000)
  const term = String(getQuery(event).q || '').toLowerCase().replace(/^@/, '').replace(/[^a-z0-9_]/g, '').slice(0, 20)
  if (term.length === 1) return { people: [] }
  return { people: await searchPeople(user.id, term) }
})
