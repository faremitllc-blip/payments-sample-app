import { rateLimit, requireUser } from '../../utils/auth'
import { cashoutConfig, feeFor, patchCashout, type CashoutRow } from '../../utils/cashout'
import { assertWithinLimits, audit, isVerified } from '../../utils/compliance'
import { allUsdcBalances } from '../../utils/crosschain'
import { isUuid, sendUsdc } from '../../utils/circle'
import { dbRequest, getWalletRow } from '../../utils/db'
import { assertSpendable } from '../../utils/pockets'
import { assertSecurity, requirePasskeyApproval, shortCode } from '../../utils/security'
import { CASHOUT_PARTNERS } from '../../../utils/cashoutRules'
import { CURRENCIES } from '../../../utils/currencies'

const q = encodeURIComponent

const clean = (v: unknown, max: number) =>
  typeof v === 'string' ? v.replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, max) : ''

// Takes USDC from the person's wallet and creates a code they can show at a partner counter.
export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  rateLimit(user.id, 'cashout', 5, 60_000)
  const b = (await readBody<any>(event)) || {}
  const cfg = cashoutConfig()

  if (!cfg.treasury) {
    throw createError({ statusCode: 503, statusMessage: 'Cash-out is not switched on yet. Please check back soon.' })
  }
  if (!(await isVerified(user.id))) {
    throw createError({ statusCode: 403, statusMessage: 'Verify your identity first. Cash-out is for verified accounts.' })
  }

  const amountText = String(b.amount ?? '').trim()
  const amount = Number(amountText)
  if (!/^\d+(\.\d{1,2})?$/.test(amountText) || !(amount > 0)) {
    throw createError({ statusCode: 400, statusMessage: 'Enter an amount with up to 2 decimals' })
  }
  if (amount < cfg.min || amount > cfg.max) {
    throw createError({ statusCode: 400, statusMessage: `Cash-out is between ${cfg.min} and ${cfg.max} USDC at a time` })
  }
  // "Send to a phone": the money can only be added to the receiver's own Mondo account. No cash, no fee.
  const accountOnly = b.accountOnly === true
  if (accountOnly && !cfg.treasuryWalletId) {
    throw createError({ statusCode: 503, statusMessage: 'Sending to a phone is not switched on yet. Please check back soon.' })
  }
  const fee = accountOnly ? 0 : feeFor(amount)
  const payout = Math.round((amount - fee) * 100) / 100
  if (payout <= 0) throw createError({ statusCode: 400, statusMessage: 'The amount is too small after the fee' })

  const partner = accountOnly ? CASHOUT_PARTNERS[0].id : String(b.partner || '')
  if (!CASHOUT_PARTNERS.some((p) => p.id === partner)) {
    throw createError({ statusCode: 400, statusMessage: 'Choose where you want to collect' })
  }
  const currency = String(b.currency || 'USD').toUpperCase()
  if (currency !== 'USD' && !CURRENCIES.some((c) => c.code === currency)) {
    throw createError({ statusCode: 400, statusMessage: 'Choose a currency from the list' })
  }
  const country = accountOnly ? 'Mondo account' : clean(b.country, 60)
  const city = clean(b.city, 60)
  const payeeName = clean(b.payeeName, 80)
  const payeePhone = clean(b.payeePhone, 24)
  const requestId = isUuid(b.requestId) ? b.requestId : ''
  if (!country) throw createError({ statusCode: 400, statusMessage: 'Enter the country where you will collect' })
  if (accountOnly ? payeeName.length < 2 : payeeName.split(/\s+/).length < 2) {
    throw createError({ statusCode: 400, statusMessage: 'Enter the full name of the person collecting, exactly as on their ID' })
  }
  if (!requestId) throw createError({ statusCode: 400, statusMessage: 'Missing request id' })

  // A retried request returns the same cash-out instead of taking money twice.
  const again = await dbRequest<CashoutRow[]>(`cashout_requests?request_id=eq.${q(requestId)}&user_id=eq.${q(user.id)}&select=*&limit=1`)
  if (again[0]) return { cashout: view(again[0]) }

  const wallet = await getWalletRow(user.id)
  if (!wallet) throw createError({ statusCode: 404, statusMessage: 'Create your wallet first' })
  const all = await allUsdcBalances(user.id, wallet)
  await assertSpendable(user.id, amount, Number(all.total))
  await assertWithinLimits(user.id, amount)
  await assertSecurity(user.id, amount)
  await requirePasskeyApproval(user.id, 'cashout', amount, '', typeof b.approvalId === 'string' ? b.approvalId : '')

  let row: CashoutRow | undefined
  for (let i = 0; i < 4 && !row; i++) {
    try {
      row = (
        await dbRequest<CashoutRow[]>('cashout_requests?select=*', {
          method: 'POST',
          prefer: 'return=representation',
          body: {
            code: shortCode(8), user_id: user.id, request_id: requestId, amount, fee, payout_usd: payout, currency,
            partner, country, city: city || null, payee_name: payeeName, payee_phone: payeePhone || null,
            ...(accountOnly ? { account_only: true } : {}),
          },
        })
      )[0]
    } catch (err: any) {
      if (err?.data?.missingTable || i === 3) throw err
    }
  }
  const made = row!

  try {
    const transfer = await sendUsdc(wallet, cfg.treasury, amount.toFixed(2), requestId)
    await patchCashout(made.id, { status: 'ready', transfer_id: transfer.id })
    // Counted like a send, so it uses the same daily and monthly limits.
    await audit(user.id, 'transfer.sent', {
      subject: `cashout:${made.code}`,
      amount,
      detail: { cashout: true, partner, currency, transferId: transfer.id, network: wallet.blockchain, requestId },
    })
    return { cashout: view({ ...made, status: 'ready', transfer_id: transfer.id }) }
  } catch (err: any) {
    await patchCashout(made.id, { status: 'failed' }).catch(() => undefined)
    await audit(user.id, 'cashout.failed', { amount, detail: { error: err?.statusMessage || err?.message, requestId } })
    throw err
  }
})

function view(r: CashoutRow) {
  return {
    id: r.id, code: r.code, amount: Number(r.amount), fee: Number(r.fee), payoutUsd: Number(r.payout_usd),
    currency: r.currency, partner: r.partner, country: r.country, city: r.city, payeeName: r.payee_name, payeePhone: r.payee_phone || '',
    accountOnly: !!r.account_only, status: r.status, createdAt: r.created_at,
  }
}
