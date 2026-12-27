import { rateLimit, requireUser } from '../../utils/auth'
import { requireApprovedCustomer } from '../../utils/bank'
import { railForBlockchain } from '../../utils/bankRules'
import { bridgeMode, bridgeRequest } from '../../utils/bridge'
import { assertWithinLimits, audit } from '../../utils/compliance'
import { allUsdcBalances } from '../../utils/crosschain'
import { getTransactionStatus, isAddress, isUuid, sendUsdc } from '../../utils/circle'
import { dbRequest, getWalletRow } from '../../utils/db'
import { assertSpendable } from '../../utils/pockets'
import { assertSecurity, requirePasskeyApproval } from '../../utils/security'
import { patchPayout, payoutConfig, payoutView, q, type PayeeRow, type PayoutRow } from '../../utils/bankPayout'
import { railAllowed } from '../../../utils/bankPayoutRules'

const bad = (msg: string, code = 400) => createError({ statusCode: code, statusMessage: msg })

interface BridgeTransfer {
  id: string
  state?: string
  source_deposit_instructions?: { to_address?: string; amount?: string | number; payment_rail?: string; blockchain_memo?: string }
}

// Pays USDC out to a saved bank account. Bridge makes a transfer and gives a
// deposit address; the person's USDC goes there and Bridge pays the bank.
export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  rateLimit(user.id, 'bank-payout', 5, 60_000)
  const b = (await readBody<any>(event)) || {}
  const cfg = payoutConfig()

  const amountText = String(b.amount ?? '').trim()
  const amount = Number(amountText)
  if (!/^\d+(\.\d{1,2})?$/.test(amountText) || !(amount > 0)) throw bad('Enter an amount with up to 2 decimals')
  if (amount < cfg.min || amount > cfg.max) throw bad(`Bank payouts are between ${cfg.min} and ${cfg.max} USDC at a time`)
  const requestId = isUuid(b.requestId) ? b.requestId : ''
  if (!requestId) throw bad('Missing request id')

  // A retried request returns the same payout instead of sending twice.
  const again = await dbRequest<PayoutRow[]>(`bank_payouts?user_id=eq.${q(user.id)}&request_id=eq.${q(requestId)}&select=*&limit=1`)
  if (again[0] && again[0].status !== 'failed') return { payout: payoutView(again[0]) }
  // A payout that failed earlier must not be returned as if it worked. Free its
  // request id so the person can try again.
  if (again[0]) await patchPayout(again[0].id, { request_id: `${requestId}:old:${Date.now()}` })

  const mode = bridgeMode()
  if (!mode.configured) throw bad('Bank payouts are not switched on yet. Please check back soon.', 503)
  const { status } = await requireApprovedCustomer(user.id)

  const payees = await dbRequest<PayeeRow[]>(`bank_payees?id=eq.${q(String(b.payeeId || ''))}&user_id=eq.${q(user.id)}&select=*&limit=1`)
  const payee = payees[0]
  if (!payee) throw bad('Choose a saved bank account', 404)
  const rail = String(b.rail || '')
  if (!railAllowed(payee.currency, rail)) throw bad('Choose how to send: ACH or wire for dollars, SEPA for euros')

  const wallet = await getWalletRow(user.id)
  if (!wallet) throw bad('Create your wallet first', 404)
  const source = railForBlockchain(wallet.blockchain, mode.live)
  if (!source) throw bad('Bank payouts need a wallet on a real network. Your wallet is on a test network')

  const all = await allUsdcBalances(user.id, wallet)
  await assertSpendable(user.id, amount, Number(all.total))
  await assertWithinLimits(user.id, amount)
  await assertSecurity(user.id, amount)
  await requirePasskeyApproval(user.id, 'cashout', amount, '', typeof b.approvalId === 'string' ? b.approvalId : '')

  const row = (
    await dbRequest<PayoutRow[]>('bank_payouts?select=*', {
      method: 'POST',
      prefer: 'return=representation',
      body: {
        user_id: user.id, request_id: requestId, payee_id: payee.id, payee_label: payee.label, last4: payee.last4,
        amount, currency: payee.currency, rail,
      },
    })
  )[0]

  let bridgeId = ''
  try {
    const reference = rail === 'ach' ? 'MONDO' : 'Mondo payout'
    const transfer = await bridgeRequest<BridgeTransfer>('/transfers', {
      method: 'POST',
      idempotencyKey: row.id,
      body: {
        amount: amount.toFixed(2),
        on_behalf_of: status.customerId,
        source: { payment_rail: source, currency: 'usdc', from_address: wallet.address },
        destination: {
          payment_rail: rail,
          currency: payee.currency,
          external_account_id: payee.bridge_external_id,
          ...(rail === 'ach' ? { ach_reference: reference } : rail === 'wire' ? { wire_message: reference } : { sepa_reference: reference }),
        },
      },
    })
    bridgeId = transfer.id
    const to = transfer.source_deposit_instructions?.to_address || ''
    if (!isAddress(to)) throw bad('The bank partner did not give a deposit address. Nothing was sent.', 502)
    const quoted = Number(transfer.source_deposit_instructions?.amount ?? amount)
    if (Number.isFinite(quoted) && Math.abs(quoted - amount) > 0.005) throw bad('The bank partner changed the amount. Nothing was sent.', 502)
    if (transfer.source_deposit_instructions?.blockchain_memo) throw bad('This route needs a memo, which Mondo does not support yet. Nothing was sent.', 502)
    await patchPayout(row.id, { bridge_transfer_id: bridgeId, status: transfer.state || 'awaiting_funds' })

    const sent = await sendUsdc(wallet, to, amount.toFixed(2), row.id)
    await patchPayout(row.id, { circle_transfer_id: sent.id })
    // Circle accepts a transfer first and may reject it a moment later (no
    // funds, no gas). Look for a quick failure before saying it is on its way.
    for (let i = 0; i < 4; i++) {
      await new Promise((r) => setTimeout(r, 1500))
      const t = await getTransactionStatus(sent.id).catch(() => null)
      if (t && ['FAILED', 'DENIED', 'CANCELLED'].includes(t.state)) {
        throw bad(`Your USDC could not be sent${t.errorReason ? ` (${String(t.errorReason).replace(/_/g, ' ').toLowerCase()})` : ''}. Nothing was paid out. Check your balance and try again.`, 400)
      }
      if (t && ['CONFIRMED', 'COMPLETE', 'SENT'].includes(t.state)) break
    }
    await audit(user.id, 'transfer.sent', {
      subject: `bank:${row.id}`,
      amount,
      detail: { bankPayout: true, currency: payee.currency, rail, transferId: sent.id, bridgeTransferId: bridgeId, requestId },
    })
    return { payout: payoutView({ ...row, bridge_transfer_id: bridgeId, status: transfer.state || 'awaiting_funds' }) }
  } catch (err: any) {
    await patchPayout(row.id, { status: 'failed', request_id: `${requestId}:failed:${Date.now()}` }).catch(() => undefined)
    if (bridgeId) await bridgeRequest(`/transfers/${q(bridgeId)}`, { method: 'DELETE' }).catch(() => undefined)
    await audit(user.id, 'bank.payout_failed', { amount, detail: { error: err?.statusMessage || err?.message, requestId } })
    throw err
  }
})
