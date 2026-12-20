import { isUuid } from '../../utils/circle'
import { publicPost } from '../../utils/social'

// One public post, for its share link. Anyone can open it; only public posts are returned.
export default defineEventHandler(async (event) => {
  const id = getQuery(event).id
  if (!isUuid(id)) throw createError({ statusCode: 404, statusMessage: 'Post not found' })
  const post = await publicPost(id)
  if (!post) throw createError({ statusCode: 404, statusMessage: 'This post is not available' })
  return post
})
