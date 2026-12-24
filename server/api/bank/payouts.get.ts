import { requireUser } from '../../utils/auth'
import { bridgeMode, bridgeRequest } from '../../utils/bridge'
import { dbRequest } from '../../utils/db'
import { getTransactionStatus } from '../../utils/circle'
import { patchPayout, payoutView, q, type PayoutRow } from '../../utils/bankPayout'
import { isFinalPayout } from '../../../utils/bankPayoutRules'

// The user's bank payouts. Unfinished ones are checked with Bridge first.
export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  try {
    const rows = await dbRequest<PayoutRow[]>(`bank_payouts?user_id=eq.${q(user.id)}&select=*&order=created_at.desc&limit=30`)
    if (bridgeMode().configured) {
      await Promise.all(
        rows
          .filter((r) => r.bridge_transfer_id && !isFinalPayout(r.status))
          .slice(0, 6)
          .map(async (r) => {
            try {
              // If the USDC never left the wallet, the payout cannot complete.
              if (r.circle_transfer_id && r.status === 'awaiting_funds') {
                const c = await getTransactionStatus(r.circle_transfer_id).catch(() => null)
                if (c && ['FAILED', 'DENIED', 'CANCELLED'].includes(c.state)) {
                  await patchPayout(r.id, { status: 'failed' })
                  await bridgeRequest(`/transfers/${q(r.bridge_transfer_id!)}`, { method: 'DELETE' }).catch(() => undefined)
                  r.status = 'failed'
                  return
                }
              }
              const t = await bridgeRequest<{ state?: string }>(`/transfers/${q(r.bridge_transfer_id!)}`)
              if (t.state && t.state !== r.status) {
                await patchPayout(r.id, { status: t.state })
                r.status = t.state
              }
            } catch {
              /* keep the last known state */
            }
          }),
      )
    }
    return { setup: false, payouts: rows.map(payoutView) }
  } catch (err: any) {
    if (err?.data?.missingTable) return { setup: true, payouts: [] }
    throw err
  }
})
