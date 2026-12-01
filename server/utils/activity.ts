import type { CircleTransaction } from './circle'
import { updateTopupRow, type TopupRow } from './db'
import { getTransfer, mapStatus } from './owlpay'

/** The shape the screens use for one sent or received transfer. */
export function toActivityItems(items: CircleTransaction[]) {
  return items.map((t) => {
    const sent = t.transactionType === 'OUTBOUND'
    return {
      id: t.id,
      direction: sent ? 'sent' : 'received',
      state: t.state,
      amount: t.amounts && t.amounts.length > 0 ? t.amounts[0] : '',
      counterparty: sent ? t.destinationAddress || '' : t.sourceAddress || '',
      date: t.createDate || '',
      txHash: t.txHash || '',
    }
  })
}

type ChainItem = ReturnType<typeof toActivityItems>[number]

/**
 * Adds the user's bank (ACH) top-ups to the on-chain activity. A finished top-up whose USDC
 * already shows as an on-chain transfer is not listed twice: the bank entry replaces it.
 */
export function withAchActivity(chain: ChainItem[], rows: TopupRow[]) {
  const ach = rows.map((r) => {
    const done = r.status === 'credited'
    const bad = r.status === 'failed' || r.status === 'cancelled'
    const usdc = r.usdc_amount != null && Number(r.usdc_amount) > 0 ? Number(r.usdc_amount) : Number(r.amount)
    return {
      id: `ach-${r.id}`,
      direction: 'received' as const,
      state: done ? 'COMPLETE' : bad ? 'FAILED' : 'PENDING',
      amount: String(usdc),
      counterparty: '',
      date: r.created_at || '',
      txHash: String(r.usdc_tx || ''),
      kind: 'ach' as const,
      label: 'Bank transfer (ACH)',
      ref: String(r.webform_id || '').replace(/^ow:/, ''),
      bankAmount: String(r.amount),
      bankCurrency: String(r.currency || 'USD'),
      problem: bad ? String(r.error || '') : '',
      updated: r.updated_at || '',
      note: done ? 'USDC added to your wallet' : bad ? 'The bank payment did not complete' : 'Waiting for your bank (1 to 3 working days)',
    }
  })
  const hashes = new Set(ach.map((a) => a.txHash.toLowerCase()).filter(Boolean))
  const rest = chain.filter((c) => !c.txHash || !hashes.has(String(c.txHash).toLowerCase()))
  return [...ach, ...rest].sort((a, b) => (new Date(b.date).getTime() || 0) - (new Date(a.date).getTime() || 0))
}

/**
 * Bank payments that are still "waiting" are re-checked with the bank service, so a payment that
 * finished while no webhook was listening still turns Complete. At most a few are checked, each
 * with a time limit, and any failure just leaves the row as it was: this never blocks a screen.
 */
export async function refreshWaitingAch(rows: TopupRow[]): Promise<TopupRow[]> {
  const waiting = rows.filter((r) => r.status === 'waiting' && String(r.webform_id || '').startsWith('ow:')).slice(0, 5)
  if (waiting.length === 0) return rows
  await Promise.all(
    waiting.map(async (r) => {
      try {
        const t = await Promise.race([
          getTransfer(String(r.webform_id).slice(3)),
          new Promise<never>((_, no) => setTimeout(() => no(new Error('slow')), 4000)),
        ])
        const status = mapStatus(t)
        if (status === 'waiting') return
        const patch = {
          status,
          ...(t.usdc ? { usdc_amount: t.usdc } : {}),
          ...(t.txHash ? { usdc_tx: t.txHash } : {}),
          ...(status === 'failed' || status === 'cancelled' ? { error: `The bank payment ended as "${t.status}"` } : {}),
        }
        await updateTopupRow(r.id, patch)
        Object.assign(r, patch)
      } catch {
        /* leave it as it was */
      }
    }),
  )
  return rows
}
