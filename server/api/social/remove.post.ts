import { rateLimit, requireUser } from '../../utils/auth'
import { isUuid } from '../../utils/circle'
import { deletePost } from '../../utils/social'

export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  rateLimit(user.id, 'social-post', 20, 60_000)
  const b = (await readBody<{ id?: unknown }>(event)) || {}
  if (!isUuid(b.id)) throw createError({ statusCode: 400, statusMessage: 'Missing post id' })
  await deletePost(user.id, b.id)
  return { ok: true }
})
