import { rateLimit, requireUser } from '../../utils/auth'
import { feedFor } from '../../utils/social'

// A page of posts: people I follow, everyone's public posts, or my own.
export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  rateLimit(user.id, 'social-read', 60, 60_000)
  const query = getQuery(event)
  const scope = query.scope === 'discover' ? 'discover' : query.scope === 'mine' ? 'mine' : 'following'
  const raw = typeof query.before === 'string' ? query.before : ''
  const before = raw && Number.isFinite(Date.parse(raw)) ? new Date(raw).toISOString() : null
  try {
    return await feedFor(user.id, scope, before)
  } catch (err: any) {
    if (String(err?.data?.missingTable || '').startsWith('social_')) {
      return { setup: true, posts: [], authors: {}, next: null }
    }
    throw err
  }
})
