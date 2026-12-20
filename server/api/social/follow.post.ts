import { rateLimit, requireUser } from '../../utils/auth'
import { follow, settingsByHandle, unfollow } from '../../utils/social'

// Follow or unfollow by handle. Open accounts accept at once; others see a request first.
export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  rateLimit(user.id, 'social-follow', 30, 60_000)
  const b = (await readBody<{ handle?: unknown; on?: unknown }>(event)) || {}
  const handle = String(b.handle || '').toLowerCase().replace(/^@/, '')
  if (!/^[a-z0-9_]{3,20}$/.test(handle)) throw createError({ statusCode: 404, statusMessage: 'Person not found' })
  const target = await settingsByHandle(handle)
  if (!target || target.user_id === user.id) throw createError({ statusCode: 404, statusMessage: 'Person not found' })
  if (b.on === false) {
    await unfollow(user.id, target.user_id)
    return { state: null }
  }
  if (!target.onboarded || target.default_audience === 'me') {
    throw createError({ statusCode: 404, statusMessage: 'Person not found' })
  }
  return { state: await follow(user.id, target) }
})
