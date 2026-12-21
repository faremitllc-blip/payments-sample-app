import { rateLimit, requireUser } from '../utils/auth'
import { autoPost } from '../utils/social'
import { isUuid, sendUsdc } from '../utils/circle'
import { allUsdcBalances, userNetworkWallets } from '../utils/crosschain'
import { getWalletRow } from '../utils/db'
import { assertSpendable } from '../utils/pockets'
import { assertWithinLimits, audit, screenAddress } from '../utils/compliance'
import { assertSecurity, requirePasskeyApproval } from '../utils/security'
import { markRequestPaid } from '../utils/requests'

interface TransferBody {
  to?: unknown
  amount?: unknown
  requestId?: unknown
  /** Circle blockchain id of the wallet to send from, e.g. MATIC or BASE. */
  from?: unknown
  /** One-time passkey approval for exactly this payment (when the person has a passkey). */
  approvalId?: unknown
  /** The payment request link this send answers, if any. */
  requestCode?: unknown
}

// Sends USDC from the signed-in user's own wallet. The wallet is looked up from
// the verified user, never from anything the browser sends.
export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  rateLimit(user.id, 'transfer', 10, 60_000)

  const body = (await readBody<TransferBody>(event)) || {}
  const to = typeof body.to === 'string' ? body.to.trim() : ''
  const amount = typeof body.amount === 'string' ? body.amount.trim() : ''
  const requestId = isUuid(body.requestId) ? body.requestId : ''

  if (!to || !amount || !requestId) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Recipient, amount and request id are required',
    })
  }

  const main = await getWalletRow(user.id)
  if (!main) {
    throw createError({
      statusCode: 404,
      statusMessage: 'Create your wallet first',
    })
  }

  // The wallet to send from must be one of this user's own wallets. Without a
  // choice, the main wallet is used.
  let wallet = main
  const from = typeof body.from === 'string' ? body.from.trim() : ''
  if (from && from !== main.blockchain) {
    const chosen = (await userNetworkWallets(user.id)).find((w) => w.blockchain === from)
    if (!chosen) {
      throw createError({
        statusCode: 400,
        statusMessage: 'You do not have a wallet on that network',
      })
    }
    wallet = {
      user_id: user.id,
      circle_wallet_id: chosen.circleWalletId,
      address: chosen.address,
      blockchain: chosen.blockchain,
    }
  }

  // USDC set aside in a currency wallet cannot be sent.
  const all = await allUsdcBalances(user.id, main)
  await assertSpendable(user.id, Number(amount), Number(all.total))

  // Safety checks before any money moves: sanctions screening, then the user's limits.
  const screen = await screenAddress(to)
  if (screen.blocked) {
    await audit(user.id, 'transfer.blocked', { subject: to, amount: Number(amount), detail: { reason: screen.reason, provider: screen.provider, score: screen.score } })
    throw createError({
      statusCode: 403,
      statusMessage: 'We cannot send to this address. If you think this is a mistake, contact support.',
    })
  }
  if (screen.flagged) {
    await audit(user.id, 'transfer.flagged', { subject: to, amount: Number(amount), detail: { provider: screen.provider, score: screen.score, categories: screen.categories } })
  }
  await assertWithinLimits(user.id, Number(amount))
  // The person's own rules (freeze, their limits, saved addresses only), then the passkey.
  await assertSecurity(user.id, Number(amount), { to })
  await requirePasskeyApproval(user.id, 'send', Number(amount), to, typeof body.approvalId === 'string' ? body.approvalId : '')

  try {
    const transfer = await sendUsdc(wallet, to, amount, requestId)
    await audit(user.id, 'transfer.sent', {
      subject: to,
      amount: Number(amount),
      detail: {
        transferId: transfer.id,
        state: transfer.state,
        network: wallet.blockchain,
        requestId,
        screening: { provider: screen.provider || 'none', score: screen.score ?? null, flagged: !!screen.flagged },
      },
    })
    await autoPost(user.id, 'send', { ref: requestId, amount: Number(amount) })
    if (typeof body.requestCode === 'string') await markRequestPaid(body.requestCode, to, Number(amount))
    return { id: transfer.id, state: transfer.state }
  } catch (err: any) {
    await audit(user.id, 'transfer.failed', {
      subject: to,
      amount: Number(amount),
      detail: { error: err?.statusMessage || err?.message, requestId },
    })
    throw err
  }
})
