import { requireUser } from '../../utils/auth'

// Whether network fees are paid by Mondo (Circle Gas Station switched on).
export default defineEventHandler(async (event) => {
  await requireUser(event)
  return { gasSponsored: process.env.GAS_SPONSORED === '1' }
})
