import { cashoutConfig } from './cashout'
import { audit, isVerified } from './compliance'
import { sendUsdc } from './circle'
import { dbRequest, getWalletRow } from './db'

const q = encodeURIComponent

const num = (name: string, fallback: number) => {
  const v = Number(process.env[name])
  return process.env[name] !== undefined && process.env[name] !== '' && Number.isFinite(v) && v >= 0 ? v : fallback
}

export function referralConfig() {
  const c = cashoutConfig()
  return {
    // Needs the treasury wallet, because the bonus is paid from it.
    enabled: process.env.REFERRAL_BONUS_ENABLED !== 'false' && !!c.treasury && !!c.treasuryWalletId,
    bonus: num('REFERRAL_BONUS_USDC', 10),
    capPerPerson: num('REFERRAL_MAX_PER_REFERRER_USDC', 100),
    // The first money a new member receives must be at least this much for the bonus to count.
    minClaim: num('REFERRAL_MIN_CLAIM_USDC', 10),
    // Stops a flood on any one day, even if someone finds a way around the other rules.
    dailyMax: num('REFERRAL_DAILY_MAX_USDC', 100),
  }
}

interface BonusRow { id: string; referrer_id: string; new_user_id: string; amount: number; status: string }

const sum = (rows: { amount: number }[]) => rows.reduce((t, r) => t + Number(r.amount), 0)

/** What this person has earned and can still earn. Quietly empty before add-v171.sql is run. */
export async function referralSummary(userId: string) {
  const cfg = referralConfig()
  let earned = 0
  let pending = 0
  let count = 0
  try {
    const rows = await dbRequest<BonusRow[]>(`referral_bonuses?referrer_id=eq.${q(userId)}&select=amount,status`)
    earned = sum(rows.filter((r) => r.status === 'paid'))
    pending = sum(rows.filter((r) => r.status === 'pending' || r.status === 'paying'))
    count = rows.filter((r) => r.status !== 'failed').length
  } catch { /* table not created yet */ }
  return {
    enabled: cfg.enabled,
    bonus: cfg.bonus,
    cap: cfg.capPerPerson,
    earned,
    pending,
    left: Math.max(0, cfg.capPerPerson - earned - pending),
    signups: count,
  }
}

/**
 * Called when a new member adds an invite to their account. It only writes a "pending" bonus.
 * The money is paid by settleBonus, once the new member's identity is verified.
 */
export async function recordBonus(opts: {
  referrerId: string
  newUserId: string
  cashoutId: string
  claimAmount: number
  wasAlreadyMember: boolean
}): Promise<void> {
  const cfg = referralConfig()
  if (!cfg.enabled || cfg.bonus <= 0) return
  if (opts.referrerId === opts.newUserId || opts.wasAlreadyMember || opts.claimAmount < cfg.minClaim) return
  try {
    const mine = await referralSummary(opts.referrerId)
    if (mine.earned + mine.pending + cfg.bonus > cfg.capPerPerson) return
    await dbRequest('referral_bonuses', {
      method: 'POST',
      prefer: 'return=minimal',
      body: { referrer_id: opts.referrerId, new_user_id: opts.newUserId, cashout_id: opts.cashoutId, amount: cfg.bonus, status: 'pending' },
    })
  } catch (err: any) {
    // Already counted for this person, or the table is not created yet. Neither should stop the claim.
    console.warn('Sign-up bonus not recorded:', err?.statusMessage || err?.message)
  }
}

/** Pays a waiting bonus once the new member has passed identity verification. Safe to call often. */
export async function settleBonus(newUserId: string): Promise<void> {
  const cfg = referralConfig()
  if (!cfg.enabled) return
  let row: BonusRow | undefined
  try {
    row = (await dbRequest<BonusRow[]>(`referral_bonuses?new_user_id=eq.${q(newUserId)}&status=eq.pending&select=*&limit=1`))[0]
  } catch {
    return
  }
  if (!row) return
  if (!(await isVerified(newUserId))) return

  const day = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString()
  const today = await dbRequest<BonusRow[]>(`referral_bonuses?status=in.(paying,paid)&created_at=gte.${q(day)}&select=amount`)
  if (sum(today) + Number(row.amount) > cfg.dailyMax) return

  const taken = await dbRequest<BonusRow[]>(`referral_bonuses?id=eq.${q(row.id)}&status=eq.pending&select=id`, {
    method: 'PATCH',
    prefer: 'return=representation',
    body: { status: 'paying' },
  })
  if (!Array.isArray(taken) || !taken.length) return

  const back = () =>
    dbRequest(`referral_bonuses?id=eq.${q(row!.id)}&status=eq.paying`, { method: 'PATCH', prefer: 'return=minimal', body: { status: 'pending' } }).catch(() => undefined)

  try {
    const wallet = await getWalletRow(row.referrer_id)
    if (!wallet) return await back()
    const c = cashoutConfig()
    const treasury = { user_id: 'treasury', circle_wallet_id: c.treasuryWalletId, address: c.treasury, blockchain: wallet.blockchain }
    const transfer = await sendUsdc(treasury as any, wallet.address, Number(row.amount).toFixed(2), `bonus:${row.id}`)
    await dbRequest(`referral_bonuses?id=eq.${q(row.id)}`, {
      method: 'PATCH',
      prefer: 'return=minimal',
      body: { status: 'paid', transfer_id: transfer.id, paid_at: new Date().toISOString() },
    })
    await audit(row.referrer_id, 'referral.bonus_paid', { subject: `referral:${row.new_user_id}`, amount: Number(row.amount), detail: { transferId: transfer.id } })
  } catch (err: any) {
    await back()
    console.warn('Sign-up bonus not paid yet:', err?.statusMessage || err?.message)
  }
}
