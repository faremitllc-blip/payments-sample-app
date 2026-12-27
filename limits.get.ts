import { requireUser } from '../utils/auth'
import { isVerified, limitsFor, sentTotals } from '../utils/compliance'

// What the signed-in user can still send today and over 30 days.
export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  const limits = limitsFor(await isVerified(user.id))
  const totals = await sentTotals(user.id)
  return {
    tier: limits.tier,
    daily: limits.daily,
    monthly: limits.monthly,
    dayUsed: totals ? totals.day : 0,
    monthUsed: totals ? totals.month : 0,
    tracked: !!totals,
  }
})
