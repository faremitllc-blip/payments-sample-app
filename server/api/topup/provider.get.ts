import { requireUser } from '../../utils/auth'
import { providerReport } from '../../utils/openbanking'

// Shows which open banking provider is active and why. Yes/no answers only, never a key.
export default defineEventHandler(async (event) => {
  await requireUser(event)
  return providerReport()
})
