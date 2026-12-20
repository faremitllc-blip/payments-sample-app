import { rateLimit, requireUser } from '../../utils/auth'
import { respondRequest, settingsByHandle } from '../../utils/social'

export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  rateLimit(user.id, 'social-follow', 30, 60_000)
  const b = (await readBody<{ handle?: unknown; accept?: unknown }>(event)) || {}
  const handle = String(b.handle || '').toLowerCase().replace(/^@/, '')
  const target = /^[a-z0-9_]{3,20}$/.test(handle) ? await settingsByHandle(handle) : null
  if (!target) throw createError({ statusCode: 404, statusMessage: 'Person not found' })
  await respondRequest(user.id, target.user_id, b.accept === true)
  return { ok: true }
})
