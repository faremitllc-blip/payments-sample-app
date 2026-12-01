import { findTopupByRef, updateTopupRow } from '../../utils/db'
import { getTransfer, mapStatus } from '../../utils/owlpay'

// The bank service calls this address whenever a transfer changes ("transfer.status.completed" and
// so on). Nothing in the call is trusted: it only tells us which transfer to look at, and the real
// status is read back from the bank service with our own key. A forged call can therefore do
// nothing except make us re-check a transfer. Any answer other than 2xx makes OwlPay retry.
export default defineEventHandler(async (event) => {
  let body: any = null
  try {
    body = await readBody(event)
  } catch {
    return { ok: true }
  }
  const name = String(body?.event || '')
  const uuid = String(body?.uuid || body?.data?.uuid || '')
  if (!name.startsWith('transfer.') || !/^[\w-]{8,80}$/.test(uuid)) return { ok: true, ignored: true }

  const row = await findTopupByRef(`ow:${uuid}`)
  if (!row) return { ok: true, ignored: true } // not one of ours (another customer or test)
  if (row.status !== 'waiting') return { ok: true, status: row.status }

  const t = await getTransfer(uuid)
  const status = mapStatus(t)
  if (status === 'waiting') return { ok: true, status }
  await updateTopupRow(row.id, {
    status,
    ...(t.usdc ? { usdc_amount: t.usdc } : {}),
    ...(t.txHash ? { usdc_tx: t.txHash } : {}),
    ...(status === 'failed' || status === 'cancelled' ? { error: `The bank payment ended as "${t.status}"` } : {}),
  })
  return { ok: true, status }
})
