import type { CircleTransaction } from './circle'
import type { TopupRow } from './db'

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
      note: done ? 'USDC added to your wallet' : bad ? 'The bank payment did not complete' : 'Waiting for your bank (1 to 3 working days)',
    }
  })
  const hashes = new Set(ach.map((a) => a.txHash.toLowerCase()).filter(Boolean))
  const rest = chain.filter((c) => !c.txHash || !hashes.has(String(c.txHash).toLowerCase()))
  return [...ach, ...rest].sort((a, b) => (new Date(b.date).getTime() || 0) - (new Date(a.date).getTime() || 0))
}
