import { createPublicKey, createSign } from 'node:crypto'
import { cleanCredential, isSwitchOn } from './clean'

/**
 * Server-side client for Salt Edge Payment Initiation API v6 (open banking, partner account). The App ID, secret and
 * signing key come from environment variables only and never reach the browser or the code.
 *
 * Flow: create or find the customer (a "lead"), ask for a SEPA payment straight into the user's own Bridge
 * euro IBAN with "Pay with Connect", send the user to Salt Edge's hosted bank page, and later
 * read how the payment ended. Live accounts must sign every request with an RSA key.
 */

const BASE = 'https://www.saltedge.com/api/v6'
const CONNECT_PAGE = 'https://www.saltedge.com/payments/connect'

export interface SaltEdgeStarted {
  /** Stored in the top-up row: "se:<top-up id>:<connect token>:<customer id>:<payment id>". */
  webformId: string
  url: string
  expiresAt: string
}

export interface SaltEdgeCheck {
  status: 'waiting' | 'sent' | 'failed' | 'cancelled'
  paymentId?: string
  error?: string
}

/**
 * Reads the signing key however it was stored in Vercel: as normal PEM text, as PEM with "\n" typed in place of line breaks,
 * with wrapping quotes, or as one line of base64 (the whole PEM file encoded), which survives any copy and paste.
 */
export function readPem(raw: unknown): string {
  let pem = String(raw || '').trim()
  if (pem.length >= 2 && /^(["'`]).*\1$/s.test(pem)) pem = pem.slice(1, -1).trim()
  pem = pem.replace(/\\n/g, '\n')
  if (!pem.includes('PRIVATE KEY') && /^[A-Za-z0-9+/=\s]{200,}$/.test(pem)) {
    try {
      const decoded = Buffer.from(pem.replace(/\s+/g, ''), 'base64').toString('utf8')
      if (decoded.includes('PRIVATE KEY')) pem = decoded.trim()
    } catch { /* not base64 */ }
  }
  return pem
}

export function signingOff(): boolean {
  // Read straight from the server's environment, so it works even if the project settings file is older.
  const v = process.env.SALTEDGE_SIGNING || String(useRuntimeConfig().saltedgeSigning || '')
  return String(v).trim().toLowerCase() === 'off'
}

function settings(needKey = true) {
  const config = useRuntimeConfig()
  const appId = cleanCredential(config.saltedgeAppId)
  const secret = cleanCredential(config.saltedgeSecret)
  const pem = readPem(config.saltedgePrivateKey)
  if (!appId || !secret) {
    throw createError({ statusCode: 503, statusMessage: 'Open banking is not set up on the server yet' })
  }
  if (needKey && !pem.includes('PRIVATE KEY')) {
    throw createError({ statusCode: 503, statusMessage: 'The open banking signing key is not set up on the server yet' })
  }
  // This moves real money, so it works only when ALLOW_LIVE_OPENBANKING=true is set.
  if (!isSwitchOn(config.allowLiveOpenBanking)) {
    throw createError({ statusCode: 503, statusMessage: 'Live open banking is switched off' })
  }
  return { appId, secret, pem }
}

export function saltEdgeConfigured(): boolean {
  const config = useRuntimeConfig()
  return cleanCredential(config.saltedgeAppId).length > 0 && cleanCredential(config.saltedgeSecret).length > 0
}

export function isSaltEdgeRef(stored: string | null | undefined): boolean {
  return typeof stored === 'string' && stored.startsWith('se:')
}

/** "se:<top-up id>:<connect token>:<customer id>:<payment id>" */
function parseStored(stored: string): { topupId: string; token: string; customerId: string; paymentId: string } {
  const [, topupId = '', token = '', customerId = '', paymentId = ''] = stored.split(':')
  return { topupId, token, customerId, paymentId }
}

function refusal(err: any): string {
  const d = err?.data
  const e = d?.error && typeof d.error === 'object' ? d.error : d
  const parts: string[] = []
  const status = Number(err?.statusCode) || 0
  if (status) parts.push(`HTTP ${status}`)
  if (e && typeof e === 'object') {
    for (const k of ['class', 'error_class', 'message', 'error_message']) {
      if (typeof e[k] === 'string' && e[k]) parts.push(e[k])
    }
  } else if (typeof d === 'string' && d) {
    parts.push(d)
  }
  if (parts.length <= 1 && err?.message) parts.push(String(err.message))
  const text = parts.join(': ').replace(/\s+/g, ' ').slice(0, 300)
  return text || 'The bank service did not accept the request'
}

async function call<T>(path: string, method: 'GET' | 'POST', payload?: unknown, forceUnsigned = false): Promise<T> {
  const unsigned = forceUnsigned || signingOff()
  const s = settings(!unsigned)
  const url = `${BASE}${path}`
  const body = payload === undefined ? '' : JSON.stringify(payload)
  const expires = String(Math.floor(Date.now() / 1000) + 60)
  // The signed text is: expiry|METHOD|full url|body, signed with the private key (RSA, SHA-256).
  const signature = unsigned ? '' : createSign('RSA-SHA256').update(`${expires}|${method}|${url}|${body}`).sign(s.pem, 'base64')
  try {
    return await $fetch<T>(url, {
      method,
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
        'App-id': s.appId,
        Secret: s.secret,
        ...(unsigned ? {} : { 'Expires-at': expires, Signature: signature }),
      },
      body: body || undefined,
      timeout: 20_000,
    })
  } catch (err: any) {
    const status = Number(err?.statusCode) || 0
    console.error('Salt Edge request failed', method, path, status, JSON.stringify(err?.data || String(err?.message || '')).slice(0, 500))
    throw createError({ statusCode: status && status < 500 ? 400 : 502, statusMessage: refusal(err), data: err?.data })
  }
}

export async function startSaltEdgePayment(
  topupId: string,
  p: {
    amount: number
    recipientName: string
    iban: string
    reference: string
    email: string
    userId: string
    knownCustomerId?: string
    clientIp: string
    returnUri: string
    providerCode?: string
    country?: string
  },
): Promise<SaltEdgeStarted> {
  // Reuse the customer made for this user's earlier top-up, otherwise create one.
  let customerId = /^[0-9]{1,30}$/.test(p.knownCustomerId || '') ? String(p.knownCustomerId) : ''
  if (!customerId) {
    const created = await call<{ data?: { customer_id?: string | number } }>('/customers', 'POST', {
      data: { email: p.email, identifier: p.userId },
    })
    customerId = String(created?.data?.customer_id || '')
  }
  if (!/^[0-9]{1,30}$/.test(customerId)) {
    throw createError({ statusCode: 502, statusMessage: 'The bank service gave an unexpected answer' })
  }

  const ip = /^[0-9a-fA-F:.]{3,45}$/.test(p.clientIp) ? p.clientIp : '127.0.0.1'
  const reference = p.reference.slice(0, 140)
  const country = p.iban.slice(0, 2).toUpperCase()
  const create = (template: string) =>
    call<{ data?: { payment_url?: string; payment_id?: string | number; expires_at?: string } }>(
    '/payments/create',
    'POST',
    {
      data: {
        customer_id: customerId,
        template_identifier: template,
        return_error_class: true,
        ...(/^[a-z0-9_-]{2,80}$/i.test(p.providerCode || '')
          ? {
              // The customer already picked a bank in Mondo, so go straight to it.
              provider: { code: p.providerCode, include_sandboxes: false },
              widget: { skip_provider_selection: true },
            }
          : /^[A-Z]{2}$/.test(p.country || '')
            ? { widget: { popular_providers_country: p.country, allowed_countries: [p.country] } }
            : {}),
        attempt: { return_to: p.returnUri, locale: 'en' },
        payment_attributes: {
          end_to_end_id: topupId.replace(/-/g, ''),
          reference,
          description: reference,
          customer_last_logged_at: new Date().toISOString().replace(/\.\d+Z$/, 'Z'),
          customer_ip_address: ip,
          amount: p.amount.toFixed(2),
          currency_code: 'EUR',
          creditor_iban: p.iban,
          creditor_name: p.recipientName,
          creditor_country_code: /^[A-Z]{2}$/.test(country) ? country : 'DE',
        },
      },
    },
  )
  // Many banks only take instant euro payments, so offer instant or standard first. If this
  // account does not have that type switched on, fall back to the standard one.
  let res
  try {
    res = await create('SEPA_INSTANT_OR_SEPA')
  } catch (err: any) {
    if (Number(err?.statusCode) !== 400) throw err
    res = await create('SEPA')
  }
  const payUrl = String(res?.data?.payment_url || '')
  const paymentId = String(res?.data?.payment_id || '')
  let token = ''
  let host = ''
  try {
    const u = new URL(payUrl)
    host = u.hostname
    token = u.searchParams.get('token') || ''
  } catch {
    host = ''
  }
  // Only send the customer to Salt Edge's own page.
  if (
    !token ||
    !/(^|\.)saltedge\.com$/i.test(host) ||
    !/^[A-Za-z0-9_.~-]{8,2000}$/.test(token) ||
    !/^[0-9]{1,30}$/.test(paymentId)
  ) {
    throw createError({ statusCode: 502, statusMessage: 'The bank service gave an unexpected address' })
  }
  return {
    webformId: `se:${topupId}:${token}:${customerId}:${paymentId}`,
    url: `${CONNECT_PAGE}?token=${encodeURIComponent(token)}`,
    expiresAt: res?.data?.expires_at || new Date(Date.now() + 15 * 60_000).toISOString(),
  }
}

/** The bank page address for a payment that was already started. */
export function saltEdgeLink(stored: string): string {
  return `${CONNECT_PAGE}?token=${encodeURIComponent(parseStored(stored).token)}`
}

/** Reads how the payment is going. Never changes anything at the bank. */
export async function checkSaltEdgePayment(stored: string): Promise<SaltEdgeCheck> {
  const { paymentId } = parseStored(stored)
  if (!/^[0-9]{1,30}$/.test(paymentId)) return { status: 'waiting' }
  const res = await call<{ data?: { status?: string } }>(`/payments/${paymentId}`, 'GET')
  const state = String(res?.data?.status || '').toLowerCase()
  if (state === 'executed' || state === 'settled') return { status: 'sent', paymentId }
  if (state === 'failed') {
    return { status: 'failed', paymentId, error: 'The bank did not complete the payment' }
  }
  // initiated, authorizing, authorized: still going.
  return { status: 'waiting', paymentId }
}


export interface SaltEdgeBank {
  code: string
  name: string
  logo: string
}

const BANK_CACHE = new Map<string, { at: number; banks: SaltEdgeBank[]; seen: SaltEdgeSeen }>()

export interface SaltEdgeSeen {
  total: number
  templates: Record<string, number>
}
const PAYABLE = new Set(['SEPA', 'SEPA_INSTANT', 'SEPA_INSTANT_OR_SEPA'])

/** Banks in a country that can take a euro (SEPA) payment, from Salt Edge. Kept for an hour. */
/** A read-only lookup that proves the App ID, Secret and signing key are accepted. It creates nothing and moves no money. */
export async function testSaltEdge(): Promise<{ ok: boolean; message: string; unsigned: { ok: boolean; message: string } }> {
  const run = async (unsigned: boolean) => {
    try {
      const res = await call<{ data?: any[] }>('/providers?country_code=DE&per_page=1&include_sandboxes=false', 'GET', undefined, unsigned)
      return { ok: true, message: `accepted (${Array.isArray(res?.data) ? res.data.length : 0} bank returned)` }
    } catch (e: any) {
      let extra = ''
      try { extra = e?.data ? ` | Salt Edge said: ${JSON.stringify(e.data).slice(0, 400)}` : '' } catch { /* ignore */ }
      return { ok: false, message: String(e?.statusMessage || e?.message || 'failed').slice(0, 300) + extra }
    }
  }
  const signed = await run(false)
  const unsigned = await run(true)
  return { ...signed, unsigned }
}

/** How many banks Salt Edge offers this account per country: real ones, and in total including test banks. Read-only. */
export async function bankCounts(): Promise<Record<string, string>> {
  const out: Record<string, string> = {}
  await Promise.all(
    ['DE', 'FR', 'NL', 'SE', 'LT', 'IE', 'GB'].map(async (cc) => {
      try {
        const [live, all] = await Promise.all([
          call<{ data?: any[] }>(`/providers?country_code=${cc}&per_page=100&include_pis_fields=true&include_sandboxes=false&exclude_inactive=true`, 'GET', undefined, true),
          call<{ data?: any[] }>(`/providers?country_code=${cc}&per_page=100&include_pis_fields=true&include_sandboxes=true&exclude_inactive=true`, 'GET', undefined, true),
        ])
        const withPay = (r: { data?: any[] }) => (r?.data || []).filter((i) => Array.isArray(i?.payment_templates) && i.payment_templates.length > 0).length
        out[cc] = `real banks ${live?.data?.length ?? 0} (${withPay(live)} can take payments), all incl. test banks ${all?.data?.length ?? 0}`
      } catch (e: any) {
        out[cc] = `error: ${String(e?.statusMessage || e?.message || '').slice(0, 120)}`
      }
    }),
  )
  return out
}

/** Partial look at the credentials, so they can be compared with the Salt Edge page without revealing them. */
export function saltEdgeFingerprint() {
  const config = useRuntimeConfig()
  const id = cleanCredential(config.saltedgeAppId)
  const sec = cleanCredential(config.saltedgeSecret)
  return {
    appId: id ? `${id.slice(0, 4)}…${id.slice(-4)} (${id.length} characters)` : 'empty',
    secret: sec ? `ends …${sec.slice(-2)} (${sec.length} characters)` : 'empty',
    // The public half that belongs to the private key in Vercel. Compare it with the public key saved on the Salt Edge API key.
    publicKeyMarker: (() => {
      try {
        const pub = createPublicKey(readPem(config.saltedgePrivateKey)).export({ type: 'spki', format: 'pem' }).toString()
        const body = pub.replace(/-----[^-]+-----|\s+/g, '')
        return `${body.slice(44, 56)} (the 12 characters after "MIIBIjANBgkq…CAQEA")`
      } catch {
        return 'could not be read from the key in Vercel'
      }
    })(),
  }
}

export async function listSaltEdgeBanks(country: string): Promise<{ banks: SaltEdgeBank[]; seen: SaltEdgeSeen }> {
  const cc = country.toUpperCase()
  const seen: SaltEdgeSeen = { total: 0, templates: {} }
  if (!/^[A-Z]{2}$/.test(cc)) return { banks: [], seen }
  const hit = BANK_CACHE.get(cc)
  if (hit && Date.now() - hit.at < 3_600_000) return { banks: hit.banks, seen: hit.seen }

  const banks: SaltEdgeBank[] = []
  let from = ''
  for (let page = 0; page < 6; page++) {
    const q =
      `country_code=${cc}&include_pis_fields=true&include_sandboxes=false&exclude_inactive=true&per_page=100` +
      (from ? `&from_id=${encodeURIComponent(from)}` : '')
    const res = await call<{ data?: any[]; meta?: { next_id?: string | null } }>(`/providers?${q}`, 'GET')
    for (const item of res?.data || []) {
      const templates: unknown[] = Array.isArray(item?.payment_templates) ? item.payment_templates : []
      seen.total++
      for (const t of templates) seen.templates[String(t)] = (seen.templates[String(t)] || 0) + 1
      if (!templates.some((t) => PAYABLE.has(String(t)))) continue
      const code = String(item?.code || '')
      if (!/^[a-z0-9_-]{2,80}$/i.test(code) || String(item?.status || 'active') !== 'active') continue
      const logo = String(item?.logo_url || '')
      banks.push({
        code,
        name: String(item?.name || code).slice(0, 80),
        logo: /^https:\/\//.test(logo) ? logo : '',
      })
    }
    const next = res?.meta?.next_id
    if (!next) break
    from = String(next)
  }
  banks.sort((a, b) => a.name.localeCompare(b.name))
  BANK_CACHE.set(cc, { at: Date.now(), banks, seen })
  return { banks, seen }
}
