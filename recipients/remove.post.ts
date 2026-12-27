import { rateLimit, requireUser } from '../../utils/auth'
import { audit } from '../../utils/compliance'
import { deleteRecipient } from '../../utils/db'
import { isUuid } from '../../utils/circle'

export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  rateLimit(user.id, 'recipient', 20, 60_000)
  const body = (await readBody<{ id?: unknown }>(event)) || {}
  if (!isUuid(body.id)) {
    throw createError({ statusCode: 400, statusMessage: 'Missing recipient id' })
  }
  await deleteRecipient(user.id, body.id)
  await audit(user.id, 'recipient.removed', { detail: { id: body.id } })
  return { ok: true }
})
