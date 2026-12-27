import { rateLimit, requireUser } from '../../utils/auth'
import { cashoutConfig } from '../../utils/cashout'
import { audit, isVerified } from '../../utils/compliance'
import { createWalletForUser, sendUsdc } from '../../utils/circle'
import { dbRequest, getWalletRow } from '../../utils/db'
import { recordBonus, settleBonus } from '../../utils/referral'

const q = encodeURIComponent

/**
 * The person who got a cash pickup link adds the money to their own Mondo wallet instead of
 * collecting cash. The USDC goes from Mondo's treasury wallet to theirs. The pickup code
 * works once: whichever happens first (cash paid, cancelled, or this) closes it.
 */
export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  rateLimit(user.id, 'claim', 5, 60_000)
  const b = (await readBody<any>(event)) || {}
  const code = String(b.code || '').toUpperCase().replace(/[^A-Z0-9]/g, '')
  const cfg = cashoutConfig()
  if (!cfg.treasury || !cfg.treasuryWalletId) {
    throw createError({ statusCode: 503, statusMessage: 'Adding this to your account is not switched on yet. You can still collect the cash.' })
  }
  if (!/^[A-Z0-9]{8}$/.test(code)) throw createError({ statusCode: 404, statusMessage: 'This pickup link is not available' })

  const row = (await dbRequest<any[]>(`cashout_requests?code=eq.${q(code)}&select=*&limit=1`))[0]
  if (!row || ['pending', 'failed'].includes(row.status)) throw createError({ statusCode: 404, statusMessage: 'This pickup link is not available' })
  if (row.status !== 'ready') throw createError({ statusCode: 400, statusMessage: 'This pickup has already been used or cancelled' })
  if (row.user_id === user.id) {
    throw createError({ statusCode: 400, statusMessage: 'This is your own pickup. Use Cancel on the Cash pickup page to get the money back.' })
  }

  const amount = Number(row.payout_usd)
  if (amount > cfg.claimUnverifiedMax && !(await isVerified(user.id))) {
    throw createError({ statusCode: 403, statusMessage: `Verify your identity to add more than ${cfg.claimUnverifiedMax} USDC to your account.` })
  }

  const wasAlreadyMember = !!(await getWalletRow(user.id))
  const wallet = await createWalletForUser(user.id)

  // Closes the code before any money moves. Only one person can win this.
  const taken = await dbRequest<any[]>(`cashout_requests?id=eq.${q(row.id)}&status=eq.ready&select=id`, {
    method: 'PATCH',
    prefer: 'return=representation',
    body: { status: 'claiming', claimed_by: user.id, claimed_at: new Date().toISOString() },
  })
  if (!Array.isArray(taken) || !taken.length) throw createError({ statusCode: 400, statusMessage: 'This pickup has already been used or cancelled' })

  try {
    const treasury = { user_id: 'treasury', circle_wallet_id: cfg.treasuryWalletId, address: cfg.treasury, blockchain: wallet.blockchain }
    const transfer = await sendUsdc(treasury, wallet.address, amount.toFixed(2), `claim:${row.id}`)
    await dbRequest(`cashout_requests?id=eq.${q(row.id)}`, {
      method: 'PATCH',
      prefer: 'return=minimal',
      body: { status: 'claimed', claim_transfer_id: transfer.id },
    })
    await audit(user.id, 'cashout.claimed', { subject: `cashout:${code}`, amount, detail: { transferId: transfer.id } })
    await audit(row.user_id, 'cashout.claimed_by_receiver', { subject: `cashout:${code}`, amount })
    // The sender earns a sign-up bonus once this new member is verified.
    await recordBonus({ referrerId: row.user_id, newUserId: user.id, cashoutId: row.id, claimAmount: amount, wasAlreadyMember })
    await settleBonus(user.id).catch(() => undefined)
    return { ok: true, amount, address: wallet.address }
  } catch (err: any) {
    // Nothing moved, so open the code again.
    await dbRequest(`cashout_requests?id=eq.${q(row.id)}&status=eq.claiming`, {
      method: 'PATCH',
      prefer: 'return=minimal',
      body: { status: 'ready', claimed_by: null, claimed_at: null },
    }).catch(() => undefined)
    await audit(user.id, 'cashout.claim_failed', { subject: `cashout:${code}`, amount, detail: { error: err?.statusMessage || err?.message } })
    throw err
  }
})
