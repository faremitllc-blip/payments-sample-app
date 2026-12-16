import { insertAuditRow, sumAuditAmount } from './db'
import { requireApprovedCustomer } from './bank'
import { memoGet, memoSet } from './memo'

/**
 * Safety checks around sending money: limits by identity level, sanctions
 * screening of the destination address, and an audit trail.
 *
 * Everything here reads plain environment variables, so the numbers can be set
 * in Vercel without a code change. The defaults are deliberately small. They are
 * placeholders until your compliance programme sets the real limits.
 */

function num(name: string, fallback: number): number {
  const value = Number(process.env[name])
  return Number.isFinite(value) && value > 0 ? value : fallback
}

export interface SendLimits {
  tier: 'basic' | 'verified'
  daily: number
  monthly: number
}

export function limitsFor(verified: boolean): SendLimits {
  return verified
    ? {
        tier: 'verified',
        daily: num('LIMIT_DAILY_VERIFIED_USDC', 500),
        monthly: num('LIMIT_MONTHLY_VERIFIED_USDC', 2000),
      }
    : {
        tier: 'basic',
        daily: num('LIMIT_DAILY_BASIC_USDC', 50),
        monthly: num('LIMIT_MONTHLY_BASIC_USDC', 150),
      }
}

/** True once the user's identity check (KYC and terms) is approved. Any error counts as not verified. */
export async function isVerified(userId: string): Promise<boolean> {
  try {
    await requireApprovedCustomer(userId)
    return true
  } catch {
    return false
  }
}

const DAY = 24 * 60 * 60 * 1000

export async function sentTotals(userId: string): Promise<{ day: number; month: number } | null> {
  try {
    const now = Date.now()
    const [day, month] = await Promise.all([
      sumAuditAmount(userId, 'transfer.sent', new Date(now - DAY).toISOString()),
      sumAuditAmount(userId, 'transfer.sent', new Date(now - 30 * DAY).toISOString()),
    ])
    return { day, month }
  } catch (err: any) {
    // Before add-compliance.sql is run there is no table to read. Do not stop all sending for that.
    console.warn('Send limits could not be read:', err?.statusMessage || err?.message)
    return null
  }
}

/** Stops a transfer that would go over the user's daily or 30 day limit. */
export async function assertWithinLimits(userId: string, amount: number): Promise<void> {
  const limits = limitsFor(await isVerified(userId))
  const totals = await sentTotals(userId)
  if (!totals) return
  const dayLeft = Math.max(0, limits.daily - totals.day)
  const monthLeft = Math.max(0, limits.monthly - totals.month)
  if (amount > dayLeft) {
    throw createError({
      statusCode: 400,
      statusMessage:
        limits.tier === 'basic'
          ? `This is over your daily limit. You can send ${dayLeft.toFixed(2)} USDC more today. Verify your identity to raise your limits.`
          : `This is over your daily limit. You can send ${dayLeft.toFixed(2)} USDC more today.`,
    })
  }
  if (amount > monthLeft) {
    throw createError({
      statusCode: 400,
      statusMessage: `This is over your 30 day limit. You can send ${monthLeft.toFixed(2)} USDC more in the next 30 days.`,
    })
  }
}

export interface ScreenResult {
  blocked: boolean
  /** Risky but not blocked: the transfer goes ahead and is flagged in the audit trail. */
  flagged?: boolean
  reason?: string
  provider?: string
  score?: number
  categories?: string[]
}

// Categories that always stop a transfer. Mirrors the defaults in AnChain.AI's own open-source SDK.
const BAD_CATEGORIES = [
  'sanction', 'mixer', 'ransomware', 'terrorism', 'darknet', 'hacker', 'scam', 'malware', 'blackmail',
]

function provider(): 'anchain' | 'chainalysis' | 'none' {
  if (process.env.ANCHAIN_API_KEY) return 'anchain'
  if (process.env.SANCTIONS_API_KEY) return 'chainalysis'
  return 'none'
}

/**
 * Pulls the score and categories out of an AnChain.AI response without assuming one exact shape.
 * It looks for `score` / `risk_score` and for category-like lists (`category`, `categories`,
 * `risk_factors`, `detail`, `labels`, `tags`) at the top level and inside any wrapper object
 * (such as `data` or `result`), down to four levels.
 */
export function readAnchain(res: any): { score: number | null; categories: string[]; shape: string[] } {
  const cats: string[] = []
  let score: number | null = null
  const add = (v: unknown) => {
    if (typeof v === 'string') cats.push(v.toLowerCase())
    else if (Array.isArray(v)) v.forEach(add)
    else if (v && typeof v === 'object') {
      add((v as any).category)
      add((v as any).detail)
      add((v as any).name)
    }
  }
  const CAT_KEYS = ['category', 'categories', 'risk_factors', 'detail', 'labels', 'tags']
  const walk = (o: any, depth: number) => {
    if (!o || typeof o !== 'object' || depth > 4) return
    if (score === null) {
      for (const k of ['score', 'risk_score']) {
        const raw = o[k]
        if ((typeof raw === 'number' || (typeof raw === 'string' && raw.trim() !== '')) && Number.isFinite(Number(raw))) {
          score = Number(raw)
          break
        }
      }
    }
    for (const k of CAT_KEYS) if (k in o) add(o[k])
    for (const v of Object.values(o)) if (v && typeof v === 'object') walk(v, depth + 1)
  }
  walk(res, 0)
  const shape = res && typeof res === 'object' ? Object.keys(res) : [typeof res]
  return { score, categories: cats, shape }
}

async function screenWithAnchain(address: string): Promise<ScreenResult> {
  const key = process.env.ANCHAIN_API_KEY || ''
  const base = (process.env.ANCHAIN_BASE_URL || 'https://api.anchainai.com').replace(/\/+$/, '')
  const cacheKey = `screen:anchain:${address.toLowerCase()}`
  const cached = memoGet<ScreenResult>(cacheKey)
  if (cached) return cached
  const blockScore = num('ANCHAIN_BLOCK_SCORE', 80)
  const flagScore = num('ANCHAIN_FLAG_SCORE', 51)
  let res: any
  try {
    // EVM addresses are the same on every EVM network, so one chain code covers Polygon, Base and the rest.
    res = await $fetch(`${base}/api/intel/address/score`, {
      headers: { 'x-api-key': key, Accept: 'application/json' },
      query: { proto: 'eth', address },
      timeout: 9000,
    })
  } catch (err: any) {
    const status = err?.statusCode || err?.response?.status || 0
    console.error('AnChain.AI screening failed', status, err?.message)
    throw createError({
      statusCode: 503,
      statusMessage: `We could not complete our safety check just now. Please try again in a minute. (code: ${status ? `http-${status}` : 'slow-or-unreachable'})`,
      data: { reason: status ? `provider-http-${status}` : 'provider-unreachable-or-slow' },
    })
  }
  const read = readAnchain(res)
  if (read.score === null && read.categories.length === 0) {
    // A reply we cannot read is not a pass. Say so in the logs and stop the transfer.
    console.error('AnChain.AI reply not understood. Top-level keys:', read.shape.join(','), String(JSON.stringify(res)).slice(0, 600))
    throw createError({
      statusCode: 503,
      statusMessage: 'We could not complete our safety check just now. Please try again in a minute. (code: reply-format)',
      data: { reason: 'reply-not-understood', keys: read.shape.slice(0, 12) },
    })
  }
  const bad = read.categories.find((c) => BAD_CATEGORIES.some((b) => c.includes(b)))
  const out: ScreenResult = {
    blocked: !!bad || (read.score !== null && read.score >= blockScore),
    flagged: read.score !== null && read.score >= flagScore,
    reason: bad ? `category:${bad}` : read.score !== null && read.score >= blockScore ? 'risk-score' : undefined,
    provider: 'anchain',
    score: read.score ?? undefined,
    categories: read.categories,
  }
  memoSet(cacheKey, out, 6 * 60 * 60 * 1000)
  return out
}

/**
 * Test helper for set-up. Calls AnChain.AI and returns what came back (status, field names,
 * a trimmed copy of the reply and how we read it). Never includes the key. Only reachable
 * when SCREENING_DEBUG=1 is set.
 */
export async function anchainDiagnose(address: string) {
  const key = process.env.ANCHAIN_API_KEY || ''
  const base = (process.env.ANCHAIN_BASE_URL || 'https://api.anchainai.com').replace(/\/+$/, '')
  try {
    const res: any = await $fetch(`${base}/api/intel/address/score`, {
      headers: { 'x-api-key': key, Accept: 'application/json' },
      query: { proto: 'eth', address },
      timeout: 8000,
    })
    const read = readAnchain(res)
    return { ok: true, base, read, reply: String(JSON.stringify(res)).slice(0, 2500) }
  } catch (err: any) {
    return {
      ok: false,
      base,
      status: err?.statusCode || err?.response?.status || null,
      message: String(err?.message || '').replace(key || '\u0000', '***').slice(0, 400),
      reply: String(JSON.stringify(err?.data ?? null)).slice(0, 1500),
    }
  }
}

async function screenWithChainalysis(address: string): Promise<ScreenResult> {
  try {
    const res: any = await $fetch(`https://public.chainalysis.com/api/v1/address/${encodeURIComponent(address)}`, {
      headers: { 'X-API-Key': process.env.SANCTIONS_API_KEY || '', Accept: 'application/json' },
      timeout: 6000,
    })
    const hits = Array.isArray(res?.identifications) ? res.identifications : []
    return { blocked: hits.length > 0, reason: hits.length ? 'sanctions' : undefined, provider: 'chainalysis' }
  } catch (err: any) {
    console.error('Sanctions screening failed', err?.statusCode, err?.message)
    throw createError({
      statusCode: 503,
      statusMessage: 'We could not complete our safety check just now. Please try again in a minute.',
    })
  }
}

/**
 * Checks a destination address against a blocklist (BLOCKED_ADDRESSES, comma
 * separated) and then against a screening provider: AnChain.AI when
 * ANCHAIN_API_KEY is set, otherwise Chainalysis when SANCTIONS_API_KEY is set.
 * If a provider is configured but cannot give a usable answer, the transfer is
 * stopped rather than sent unchecked.
 */
export async function screenAddress(address: string): Promise<ScreenResult> {
  const lower = address.toLowerCase()
  const blocklist = (process.env.BLOCKED_ADDRESSES || '')
    .split(',')
    .map((a) => a.trim().toLowerCase())
    .filter(Boolean)
  if (blocklist.includes(lower)) return { blocked: true, reason: 'blocklist', provider: 'blocklist' }

  const which = provider()
  if (which === 'anchain') return await screenWithAnchain(address)
  if (which === 'chainalysis') return await screenWithChainalysis(address)
  return { blocked: false }
}

export function screeningProvider(): string {
  return provider()
}

export function sanctionsConfigured(): boolean {
  return provider() !== 'none'
}

/** Writes to the audit trail. A failure is logged but never stops the payment that is being recorded. */
export async function audit(
  userId: string | null,
  action: string,
  data: { subject?: string; amount?: number; detail?: Record<string, unknown> } = {},
): Promise<void> {
  try {
    await insertAuditRow({
      user_id: userId,
      action,
      subject: data.subject ?? null,
      amount: data.amount ?? null,
      detail: data.detail || {},
    })
  } catch (err: any) {
    console.error('Audit log write failed', action, err?.statusMessage || err?.message)
  }
}
