import { rateLimit, requireUser } from '../../utils/auth'
import { isUuid } from '../../utils/circle'
import { cleanNote } from '../../../utils/socialText'
import { canSee, getPost, reportPost } from '../../utils/social'

export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  rateLimit(user.id, 'social-report', 10, 60_000)
  const b = (await readBody<{ id?: unknown; reason?: unknown }>(event)) || {}
  if (!isUuid(b.id)) throw createError({ statusCode: 400, statusMessage: 'Missing post id' })
  const post = await getPost(b.id)
  if (!post || !(await canSee(user.id, post))) throw createError({ statusCode: 404, statusMessage: 'Post not found' })
  await reportPost(user.id, post.id, cleanNote(b.reason).slice(0, 200))
  return { ok: true }
})
