import { rateLimit, requireUser } from '../utils/auth'
import { screenAddress, screeningProvider } from '../utils/compliance'

// Lets you test the screening set-up with any wallet address. Signed-in users only,
// five checks a minute, nothing is written to the audit trail.
export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  rateLimit(user.id, 'screen-test', 5, 60_000)
  const provider = screeningProvider()
  const address = String(getQuery(event).address || '').trim()
  if (!address) return { provider, configured: provider !== 'none' }
  if (!/^0x[a-fA-F0-9]{40}$/.test(address)) {
    throw createError({ statusCode: 400, statusMessage: 'Enter a valid wallet address' })
  }
  const result = await screenAddress(address)
  return { provider, configured: provider !== 'none', address, ...result }
})
