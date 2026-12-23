import { requireUser } from '../../utils/auth'
import { getBankCustomer } from '../../utils/db'
import { refreshBankStatus } from '../../utils/bank'
import { bridgeMode } from '../../utils/bridge'
import { dbRequest } from '../../utils/db'
import { payeeView, payoutConfig, q, type PayeeRow } from '../../utils/bankPayout'

// The user's saved bank accounts, plus what is needed to show the page.
export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  const cfg = payoutConfig()
  const mode = bridgeMode()
  let approved = false
  if (mode.configured) {
    const row = await getBankCustomer(user.id)
    if (row) {
      try {
        approved = (await refreshBankStatus(row, { cached: true })).approved
      } catch {
        approved = false
      }
    }
  }
  try {
    const rows = await dbRequest<PayeeRow[]>(`bank_payees?user_id=eq.${q(user.id)}&select=*&order=created_at.desc`)
    return { setup: false, enabled: mode.configured, approved, min: cfg.min, max: cfg.max, payees: rows.map(payeeView) }
  } catch (err: any) {
    if (err?.data?.missingTable) return { setup: true, enabled: mode.configured, approved, min: cfg.min, max: cfg.max, payees: [] }
    throw err
  }
})
