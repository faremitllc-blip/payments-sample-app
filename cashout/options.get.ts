import { requireUser } from '../../utils/auth'
import { cashoutConfig } from '../../utils/cashout'
import { isVerified } from '../../utils/compliance'

export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  const c = cashoutConfig()
  return {
    enabled: !!c.treasury,
    verified: await isVerified(user.id),
    min: c.min,
    max: c.max,
    feePercent: c.feePercent,
    feeMin: c.feeMin,
  }
})
