import { createHash, randomBytes } from 'node:crypto'
import { dbRequest, listRecipients } from './db'
import { sentTotals } from './compliance'

/**
 * Per-person security: spending controls the person sets themselves, a freeze
 * switch, and passkey confirmation of sends. All of it is enforced here on the
 * server, never only in the browser.
 *
 * Until supabase/add-v159.sql is run these tables do not exist. In that case
 * the checks pass, so sending keeps working, and `setup` tells the page.
 */

const q = encodeURIComponent
const MINUTE = 60_000

export interface SecurityRow {
  user_id: string
  per_tx_limit: number | null
  daily_limit: number | null
  trusted_only: boolean
  frozen: boolean
  passkey_required: boolean
  passkey_over: number
}

export interface PasskeyRow {
  id: string
  user_id: string
  credential_id: string
  public_key: string
  counter: number
  transports: string[]
  label: string | null
  created_at: string
}

export function missing(err: any): boolean {
  return !!err?.data?.missingTable
}

export function defaultSecurity(userId: string): SecurityRow {
  return { user_id: userId, per_tx_limit: null, daily_limit: null, trusted_only: false, frozen: false, passkey_required: true, passkey_over: 0 }
}

function num(v: unknown): number | null {
  if (v === null || v === undefined || v === '') return null
  const n = Number(v)
  return Number.isFinite(n) ? n : null
}

export async function getSecurity(userId: string): Promise<{ row: SecurityRow; setup: boolean }> {
  try {
    const rows = await dbRequest<any[]>(`user_security?user_id=eq.${q(userId)}&select=*&limit=1`)
    const r = rows[0]
    if (!r) return { row: defaultSecurity(userId), setup: false }
    return {
      row: {
        user_id: userId,
        per_tx_limit: num(r.per_tx_limit),
        daily_limit: num(r.daily_limit),
        trusted_only: !!r.trusted_only,
        frozen: !!r.frozen,
        passkey_required: r.passkey_required !== false,
        passkey_over: num(r.passkey_over) ?? 0,
      },
      setup: false,
    }
  } catch (err: any) {
    if (missing(err)) return { row: defaultSecurity(userId), setup: true }
    throw err
  }
}

export async function saveSecurity(userId: string, patch: Partial<SecurityRow>): Promise<SecurityRow> {
  const { row } = await getSecurity(userId)
  const next = { ...row, ...patch, user_id: userId }
  await dbRequest('user_security?on_conflict=user_id', {
    method: 'POST',
    prefer: 'resolution=merge-duplicates,return=minimal',
    body: { ...next, updated_at: new Date().toISOString() },
  })
  return next
}

export async function listPasskeys(userId: string): Promise<PasskeyRow[]> {
  try {
    return await dbRequest<PasskeyRow[]>(`passkeys?user_id=eq.${q(userId)}&select=*&order=created_at.asc`)
  } catch (err: any) {
    if (missing(err)) return []
    throw err
  }
}

/**
 * Stops a send or cash-out that breaks the person's own rules. `trusted` is
 * checked only for sends to an address, not for cash-outs.
 */
export async function assertSecurity(
  userId: string,
  amount: number,
  opts: { to?: string } = {},
): Promise<void> {
  const { row } = await getSecurity(userId)
  if (row.frozen) {
    throw createError({
      statusCode: 403,
      statusMessage: 'Your wallet is frozen. Turn the freeze off in Security to send or cash out.',
    })
  }
  if (row.per_tx_limit !== null && amount > row.per_tx_limit) {
    throw createError({
      statusCode: 400,
      statusMessage: `This is over your own limit of ${row.per_tx_limit} USDC per transfer. You can change it in Security.`,
    })
  }
  if (row.daily_limit !== null) {
    const totals = await sentTotals(userId)
    if (totals && totals.day + amount > row.daily_limit) {
      const left = Math.max(0, row.daily_limit - totals.day)
      throw createError({
        statusCode: 400,
        statusMessage: `This is over your own daily limit. You can send ${left.toFixed(2)} USDC more today. You can change it in Security.`,
      })
    }
  }
  if (opts.to && row.trusted_only) {
    const list = await listRecipients(userId)
    const hit = list.find((r) => r.address.toLowerCase() === opts.to!.toLowerCase())
    const savedFor = hit ? Date.now() - new Date((hit as any).created_at).getTime() : -1
    if (!hit) {
      throw createError({
        statusCode: 403,
        statusMessage: 'Your safety setting only allows sends to saved addresses. Save this address in the Address book first.',
      })
    }
    if (savedFor >= 0 && savedFor < 24 * 60 * MINUTE) {
      throw createError({
        statusCode: 403,
        statusMessage: 'This address was saved less than 24 hours ago. New addresses wait a day before you can send to them.',
      })
    }
  }
}

/** The text a passkey approval is tied to, so it cannot be reused for a different payment. */
export type Purpose = 'send' | 'cashout' | 'settings'
export function boundFor(purpose: Purpose, amount: string | number, to = ''): string {
  const amt = Number(amount).toFixed(6)
  return createHash('sha256').update(`${purpose}|${to.toLowerCase()}|${amt}`).digest('hex')
}

/** True when this amount must be confirmed with a passkey. */
export async function passkeyNeeded(userId: string, amount: number): Promise<boolean> {
  const { row } = await getSecurity(userId)
  if (!row.passkey_required || amount < row.passkey_over) return false
  return (await listPasskeys(userId)).length > 0
}

export async function newChallengeRow(
  userId: string,
  purpose: string,
  challenge: string,
  bound?: string,
): Promise<string> {
  const rows = await dbRequest<Array<{ id: string }>>('passkey_challenges?select=id', {
    method: 'POST',
    prefer: 'return=representation',
    body: {
      user_id: userId,
      purpose,
      challenge,
      bound: bound || null,
      expires_at: new Date(Date.now() + 5 * MINUTE).toISOString(),
    },
  })
  return rows[0].id
}

export async function getChallengeRow(userId: string, id: string, purpose: string) {
  const rows = await dbRequest<any[]>(
    `passkey_challenges?id=eq.${q(id)}&user_id=eq.${q(userId)}&purpose=eq.${q(purpose)}&used=eq.false&select=*&limit=1`,
  )
  const r = rows[0]
  if (!r || new Date(r.expires_at).getTime() < Date.now()) {
    throw createError({ statusCode: 400, statusMessage: 'That confirmation expired. Please try again.' })
  }
  return r as { id: string; challenge: string; bound: string | null; approved: boolean }
}

export async function patchChallengeRow(id: string, patch: Record<string, unknown>) {
  await dbRequest(`passkey_challenges?id=eq.${q(id)}`, { method: 'PATCH', prefer: 'return=minimal', body: patch })
}

/**
 * Called by transfer and cash-out. When the person has a passkey that applies,
 * a valid one-time approval for exactly this payment must be sent along.
 */
export async function requirePasskeyApproval(
  userId: string,
  purpose: Purpose,
  amount: number,
  to: string,
  approvalId: string,
): Promise<void> {
  const needed = purpose === 'settings' ? (await listPasskeys(userId)).length > 0 : await passkeyNeeded(userId, amount)
  if (!needed) return
  if (!approvalId) {
    throw createError({
      statusCode: 403,
      statusMessage: 'Confirm this with your passkey to continue.',
      data: { needsPasskey: true },
    })
  }
  let row
  try {
    row = await getChallengeRow(userId, approvalId, purpose)
  } catch {
    throw createError({ statusCode: 403, statusMessage: 'Your passkey confirmation expired. Please confirm again.', data: { needsPasskey: true } })
  }
  if (!row.approved || row.bound !== boundFor(purpose, amount, to)) {
    throw createError({ statusCode: 403, statusMessage: 'That passkey confirmation does not match this payment.', data: { needsPasskey: true } })
  }
  await patchChallengeRow(approvalId, { used: true })
}

export function shortCode(len = 8): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  const bytes = randomBytes(len)
  let out = ''
  for (let i = 0; i < len; i++) out += alphabet[bytes[i] % alphabet.length]
  return out
}
