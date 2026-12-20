/**
 * Words for the Mondo feed. Used by the server (to build each post's headline) and the
 * browser (to preview a post before it is shared), so both always say the same thing.
 */
export type SocialKind = 'send' | 'topup' | 'bridge' | 'pocket' | 'note'
export type Audience = 'public' | 'followers' | 'me'

export const AUTO_KINDS: Array<{ kind: Exclude<SocialKind, 'note'>; label: string }> = [
  { kind: 'send', label: 'Sending money' },
  { kind: 'topup', label: 'Topping up' },
  { kind: 'bridge', label: 'Moving USDC between networks' },
  { kind: 'pocket', label: 'Setting money aside' },
]

export const AUDIENCE_LABEL: Record<Audience, string> = {
  public: 'Public',
  followers: 'Followers',
  me: 'Only me',
}

const NETWORKS: Record<string, string> = {
  MATIC: 'Polygon',
  'MATIC-AMOY': 'Polygon',
  ETH: 'Ethereum',
  'ETH-SEPOLIA': 'Ethereum',
  BASE: 'Base',
  'BASE-SEPOLIA': 'Base',
  ARB: 'Arbitrum',
  'ARB-SEPOLIA': 'Arbitrum',
  OP: 'Optimism',
  'OP-SEPOLIA': 'Optimism',
  AVAX: 'Avalanche',
  'AVAX-FUJI': 'Avalanche',
  SOL: 'Solana',
  'SOL-DEVNET': 'Solana',
}

export function networkLabel(code: unknown): string {
  const c = String(code || '').toUpperCase()
  return NETWORKS[c] || ''
}

function amountText(n: unknown): string {
  const v = Number(n)
  if (!Number.isFinite(v) || v <= 0) return ''
  return v.toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 2 })
}

/**
 * The first line of a post. It never contains a wallet address, a recipient name
 * or a balance. An amount appears only when the person chose to show it.
 */
export function headlineFor(
  kind: string,
  name: string,
  meta: Record<string, any> = {},
  showAmount = false,
): string {
  const amt = showAmount ? amountText(meta.amount) : ''
  switch (kind) {
    case 'send':
      return amt ? `${name} sent ${amt} USDC` : `${name} sent money`
    case 'topup':
      return amt ? `${name} added ${amt} USDC to their wallet` : `${name} topped up their wallet`
    case 'bridge': {
      const a = networkLabel(meta.from)
      const b = networkLabel(meta.to)
      const route = a && b ? ` from ${a} to ${b}` : ''
      return amt ? `${name} moved ${amt} USDC${route}` : `${name} moved USDC${route}`
    }
    case 'pocket': {
      const cur = meta.currency ? ` in ${String(meta.currency).toUpperCase()}` : ''
      return amt ? `${name} set aside ${amt} USDC${cur}` : `${name} set money aside${cur}`
    }
    default:
      return ''
  }
}

/** A note typed by the person: plain text only, no links, at most 280 characters. */
export function cleanNote(raw: unknown): string {
  return String(raw ?? '')
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .replace(/\b(?:https?:\/\/|www\.)\S+/gi, '')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
    .slice(0, 280)
}

export function timeAgo(iso: string, now = Date.now()): string {
  const s = Math.max(0, Math.round((now - new Date(iso).getTime()) / 1000))
  if (s < 60) return 'just now'
  if (s < 3600) return `${Math.floor(s / 60)}m`
  if (s < 86400) return `${Math.floor(s / 3600)}h`
  if (s < 86400 * 7) return `${Math.floor(s / 86400)}d`
  return new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })
}

export function suggestHandle(name: string, email = ''): string {
  const base = (name || email.split('@')[0] || 'mondo')
    .toLowerCase()
    .replace(/[^a-z0-9_]+/g, '')
    .slice(0, 14)
  const clean = base.length >= 3 ? base : `${base}user`.slice(0, 14)
  return clean
}
