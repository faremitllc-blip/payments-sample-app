import { rateLimit, requireUser } from '../../utils/auth'
import { isUuid } from '../../utils/circle'
import { canSee, getPost, setLike } from '../../utils/social'

export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  rateLimit(user.id, 'social-like', 60, 60_000)
  const b = (await readBody<{ id?: unknown; on?: unknown }>(event)) || {}
  if (!isUuid(b.id)) throw createError({ statusCode: 400, statusMessage: 'Missing post id' })
  const post = await getPost(b.id)
  if (!post || !(await canSee(user.id, post))) throw createError({ statusCode: 404, statusMessage: 'Post not found' })
  await setLike(user.id, post.id, b.on !== false)
  return { ok: true }
})
