import { rateLimit, requireUser } from '../../utils/auth'
import { cleanNote } from '../../../utils/socialText'
import { findPost, getSocialSettings, savePost, verifyActivity } from '../../utils/social'

const KINDS = ['send', 'topup', 'bridge', 'pocket', 'note']

// Shares an activity, or a plain note. An activity is checked first: only something that really
// happened for this person can be posted. Sharing again edits the same post.
export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  rateLimit(user.id, 'social-post', 10, 60_000)
  const b = (await readBody<Record<string, unknown>>(event)) || {}
  const kind = String(b.kind || '')
  if (!KINDS.includes(kind)) throw createError({ statusCode: 400, statusMessage: 'Choose what to share' })
  const note = cleanNote(b.note)
  const audience = b.audience === 'public' || b.audience === 'followers' ? b.audience : 'me'

  const { row, setup } = await getSocialSettings(user.id)
  if (setup) {
    throw createError({ statusCode: 503, statusMessage: 'The feed is not switched on yet. Run add-social.sql in Supabase' })
  }
  if (audience !== 'me' && !row?.handle) {
    throw createError({ statusCode: 400, statusMessage: 'Choose your handle first, so people know who is posting' })
  }

  if (kind === 'note') {
    if (!note) throw createError({ statusCode: 400, statusMessage: 'Write something to post' })
    // Editing a note sends its ref back; a new note gets a fresh one.
    const given = String(b.ref || '')
    const ref = /^[0-9a-zA-Z_-]{6,80}$/.test(given) && (await findPost(user.id, 'note', given)) ? given : crypto.randomUUID()
    const id = await savePost(user.id, 'note', ref, { body: note, audience, show_amount: false })
    return { id }
  }

  const ref = String(b.ref || '')
  if (!/^[0-9a-zA-Z_-]{6,80}$/.test(ref)) throw createError({ statusCode: 400, statusMessage: 'That activity could not be found' })
  let meta: Record<string, any> | undefined
  if (!(await findPost(user.id, kind, ref))) {
    meta = (await verifyActivity(user.id, kind, ref)) || undefined
    if (!meta) throw createError({ statusCode: 404, statusMessage: 'That activity could not be found' })
  }
  const id = await savePost(user.id, kind, ref, {
    body: note || null,
    audience,
    show_amount: b.showAmount === true,
    meta,
  })
  return { id }
})
