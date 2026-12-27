import { rateLimit, requireUser } from '../utils/auth'
import { audit, screenAddress } from '../utils/compliance'
import { listRecipients, saveRecipient } from '../utils/db'

// Saves a recipient wallet address under a name, for the Send page.
export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  rateLimit(user.id, 'recipient', 20, 60_000)
  const body = (await readBody<{ label?: unknown; address?: unknown }>(event)) || {}
  const label = typeof body.label === 'string' ? body.label.trim().slice(0, 40) : ''
  const address = typeof body.address === 'string' ? body.address.trim() : ''
  if (!label) {
    throw createError({ statusCode: 400, statusMessage: 'Give this recipient a name' })
  }
  if (!/^0x[a-fA-F0-9]{40}$/.test(address)) {
    throw createError({ statusCode: 400, statusMessage: 'Enter a valid wallet address' })
  }
  const existing = await listRecipients(user.id)
  if (existing.length >= 50 && !existing.some((r) => r.address.toLowerCase() === address.toLowerCase())) {
    throw createError({ statusCode: 400, statusMessage: 'You can save up to 50 recipients' })
  }
  // Saving a name for an address does not move money, so a screening outage must not stop it;
  // every transfer is screened again at the moment it is sent. A confirmed block still stops the save.
  const screen = await screenAddress(address).catch(() => ({ blocked: false }))
  if (screen.blocked) {
    throw createError({ statusCode: 403, statusMessage: 'We cannot save this address.' })
  }
  const row = await saveRecipient(user.id, label, address)
  await audit(user.id, 'recipient.saved', { subject: address, detail: { label } })
  return { recipient: { id: row.id, label: row.label, address: row.address } }
})
