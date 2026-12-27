import { rateLimit, requireUser } from '../../utils/auth'
import { audit } from '../../utils/compliance'
import { getSecurity, requirePasskeyApproval, saveSecurity } from '../../utils/security'

function amountOrNull(v: unknown): number | null | undefined {
  if (v === undefined) return undefined
  if (v === null || v === '') return null
  const n = Number(v)
  if (!Number.isFinite(n) || n <= 0 || n > 1_000_000) {
    throw createError({ statusCode: 400, statusMessage: 'Enter an amount above 0, or leave it empty for no limit' })
  }
  return Math.round(n * 100) / 100
}

// Saves the person's own spending controls and freeze switch.
export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  rateLimit(user.id, 'security-settings', 20, 60_000)
  const b = (await readBody<any>(event)) || {}
  const patch: Record<string, unknown> = {}
  const perTx = amountOrNull(b.perTx)
  const daily = amountOrNull(b.daily)
  if (perTx !== undefined) patch.per_tx_limit = perTx
  if (daily !== undefined) patch.daily_limit = daily
  if (typeof b.trustedOnly === 'boolean') patch.trusted_only = b.trustedOnly
  if (typeof b.frozen === 'boolean') patch.frozen = b.frozen
  if (typeof b.passkeyRequired === 'boolean') patch.passkey_required = b.passkeyRequired
  if (b.passkeyOver !== undefined) patch.passkey_over = amountOrNull(b.passkeyOver) ?? 0
  // Making the rules looser needs the passkey (when there is one), so a stolen
  // session alone cannot switch the protections off.
  const { row: cur } = await getSecurity(user.id)
  const looser =
    (patch.frozen === false && cur.frozen) ||
    (patch.trusted_only === false && cur.trusted_only) ||
    (patch.passkey_required === false && cur.passkey_required) ||
    ('per_tx_limit' in patch && cur.per_tx_limit !== null && (patch.per_tx_limit === null || (patch.per_tx_limit as number) > cur.per_tx_limit)) ||
    ('daily_limit' in patch && cur.daily_limit !== null && (patch.daily_limit === null || (patch.daily_limit as number) > cur.daily_limit)) ||
    (typeof patch.passkey_over === 'number' && patch.passkey_over > cur.passkey_over)
  if (looser) {
    await requirePasskeyApproval(user.id, 'settings', 0, '', typeof b.approvalId === 'string' ? b.approvalId : '')
  }
  const saved = await saveSecurity(user.id, patch as any)
  await audit(user.id, 'security.settings', { detail: { changed: Object.keys(patch), frozen: saved.frozen } })
  return { ok: true }
})
