import type { H3Event } from 'h3'
import { cleanCredential, isSwitchOn } from './clean'
import { checkEuroPayment, openBankingMode, startEuroPayment, webformLink } from './finapi'
import {
  checkSaltEdgePayment,
  isSaltEdgeRef,
  readPem,
  saltEdgeConfigured,
  saltEdgeLink,
  startSaltEdgePayment,
} from './saltedge'
import {
  checkTrueLayerPayment,
  isTrueLayerRef,
  startTrueLayerPayment,
  trueLayerConfigured,
  trueLayerLink,
} from './truelayer'

/**
 * One front for the open banking providers. TrueLayer is used when its keys are set,
 * unless OPENBANKING_PROVIDER=finapi. A payment remembers its own provider, so an
 * older finAPI top-up still works after switching.
 */
export function activeProvider(): 'saltedge' | 'truelayer' | 'finapi' {
  const choice = cleanCredential(useRuntimeConfig().openbankingProvider).toLowerCase()
  if (choice === 'finapi') return 'finapi'
  if (choice === 'truelayer') return 'truelayer'
  if (choice === 'saltedge') return 'saltedge'
  if (saltEdgeConfigured()) return 'saltedge'
  return trueLayerConfigured() ? 'truelayer' : 'finapi'
}

export function openBankingConfigured(): boolean {
  const p = activeProvider()
  if (p === 'saltedge') return saltEdgeConfigured()
  return p === 'truelayer' ? trueLayerConfigured() : openBankingMode().configured
}

/** The site address as the visitor sees it, e.g. https://getmondoapp.com. */
export function siteOrigin(event: H3Event): string {
  const host = getRequestHeader(event, 'x-forwarded-host') || getRequestHeader(event, 'host') || ''
  const first = host.split(',')[0].trim()
  const local = /^(localhost|127\.)/.test(first)
  return `${local ? 'http' : 'https'}://${first}`
}

export interface StartInput {
  amount: number
  recipientName: string
  iban: string
  bic?: string
  purpose: string
  payerName: string
  payerEmail: string
  origin: string
  clientIp?: string
  userId?: string
  knownCustomerId?: string
  providerCode?: string
  country?: string
}

export async function startPayment(topupId: string, p: StartInput) {
  if (activeProvider() === 'saltedge') {
    return await startSaltEdgePayment(topupId, {
      amount: p.amount,
      recipientName: p.recipientName,
      iban: p.iban,
      // The Bridge deposit message, so Bridge can match the transfer to the account.
      reference: p.purpose,
      email: p.payerEmail,
      userId: p.userId || '',
      knownCustomerId: p.knownCustomerId,
      providerCode: p.providerCode,
      country: p.country,
      clientIp: p.clientIp || '',
      returnUri: `${p.origin}/topup/return?t=${encodeURIComponent(topupId)}`,
    })
  }
  if (activeProvider() === 'truelayer') {
    return await startTrueLayerPayment(topupId, {
      amount: p.amount,
      recipientName: p.recipientName,
      iban: p.iban,
      // Short and plain: the bank statement text. A longer Bridge message is not cut, it is replaced.
      reference: p.purpose.length > 0 && p.purpose.length <= 18 ? p.purpose : 'Mondo top-up',
      payerName: p.payerName,
      payerEmail: p.payerEmail,
      returnUri: `${p.origin}/topup/return`,
    })
  }
  return await startEuroPayment(topupId, {
    amount: p.amount,
    recipientName: p.recipientName,
    iban: p.iban,
    bic: p.bic,
    purpose: p.purpose,
  })
}

export async function checkPayment(topupId: string, stored: string) {
  if (isSaltEdgeRef(stored)) return await checkSaltEdgePayment(stored)
  if (isTrueLayerRef(stored)) return await checkTrueLayerPayment(stored)
  return await checkEuroPayment(topupId, stored)
}

/** How long the bank page link works, in minutes. */
export function linkMinutes(stored: string | null | undefined): number {
  return isSaltEdgeRef(stored) || isTrueLayerRef(stored) ? 15 : 20
}

export function paymentLink(stored: string, origin: string): string {
  if (isSaltEdgeRef(stored)) return saltEdgeLink(stored)
  if (isTrueLayerRef(stored)) return trueLayerLink(stored, `${origin}/topup/return`)
  return webformLink(stored)
}

/**
 * Says which provider is active, and why, without showing any secret. Used to stop a payment
 * from quietly going to a sandbox bank when the site is meant to be live.
 */
export function providerReport() {
  const config = useRuntimeConfig()
  const chosen = cleanCredential(config.openbankingProvider).toLowerCase()
  const provider = activeProvider()
  const tlClient = cleanCredential(config.truelayerClientId)
  const fiApi = String(config.finapiApiUrl || '').trim()
  const fiWeb = String(config.finapiWebformUrl || '').trim()
  const sandbox =
    provider === 'truelayer' ? /^sandbox-/i.test(tlClient) : provider === 'finapi' ? !fiApi || !fiWeb || /sandbox/i.test(fiApi + fiWeb) : false
  const reason =
    chosen === provider ? `OPENBANKING_PROVIDER is set to ${chosen}`
    : provider === 'saltedge' ? 'Salt Edge keys are present'
    : !saltEdgeConfigured() ? 'Salt Edge App ID or Secret is missing, so it fell back'
    : 'fallback'
  return {
    provider,
    sandbox,
    reason,
    liveSwitchOn: isSwitchOn(config.allowLiveOpenBanking),
    saltEdge: {
      appId: cleanCredential(config.saltedgeAppId).length > 0,
      secret: cleanCredential(config.saltedgeSecret).length > 0,
      privateKey: readPem(config.saltedgePrivateKey).includes('PRIVATE KEY'),
      keyKind: (() => { const v = String(config.saltedgePrivateKey || ''); return !v.trim() ? 'empty' : /PUBLIC KEY/.test(v) ? 'this is a PUBLIC key, use the private one' : /PRIVATE KEY/.test(readPem(v)) ? 'private key found' : 'unrecognised text' })(),
    },
    signing: String(config.saltedgeSigning || '').trim().toLowerCase() === 'off' ? 'off' : 'on',
    explicitChoice: chosen || null,
  }
}
