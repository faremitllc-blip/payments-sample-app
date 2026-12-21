import { rateLimit, requireUser } from '../../utils/auth'
import { getWalletRow } from '../../utils/db'
import { createRequest } from '../../utils/requests'
import { cleanNote } from '../../../utils/socialText'

// Creates a payment request link for the signed-in user's own wallet.
export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  rateLimit(user.id, 'request', 15, 60_000)
  const b = (await readBody<any>(event)) || {}
  if (!(await getWalletRow(user.id))) {
    throw createError({ statusCode: 404, statusMessage: 'Create your wallet first' })
  }
  let amount: number | null = null
  if (b.amount !== undefined && b.amount !== null && String(b.amount).trim() !== '') {
    const text = String(b.amount).trim()
    if (!/^\d+(\.\d{1,6})?$/.test(text) || Number(text) <= 0 || Number(text) > 100_000) {
      throw createError({ statusCode: 400, statusMessage: 'Enter an amount above 0, or leave it empty to let the payer choose' })
    }
    amount = Number(text)
  }
  const note = typeof b.note === 'string' ? cleanNote(b.note).slice(0, 140) || null : null
  const row = await createRequest(user.id, amount, note)
  return { request: { id: row.id, code: row.code, amount: row.amount, note: row.note, status: row.status } }
})
