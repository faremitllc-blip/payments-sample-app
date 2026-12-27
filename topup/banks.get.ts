import { rateLimit, requireUser } from '../../utils/auth'
import { activeProvider } from '../../utils/openbanking'
import { listSaltEdgeBanks } from '../../utils/saltedge'

// The banks a customer can pay from. The country comes from the visitor's address, unless
// they pick another one, and the best-known banks of that country are marked so the page
// can show them first.
const TOP: Record<string, string[]> = {
  SE: ['swedbank', 'nordea', 'seb', 'danske', 'handelsbanken', 'länsförsäkringar', 'icabanken', 'skandia'],
  DK: ['danske', 'nordea', 'jyske', 'sydbank', 'nykredit'],
  FI: ['nordea', 'op ', 'danske', 'handelsbanken', 's-pankki', 'aktia'],
  NO: ['dnb', 'nordea', 'sparebank', 'handelsbanken'],
  DE: ['deutsche bank', 'commerzbank', 'sparkasse', 'volksbank', 'postbank', 'ing', 'n26', 'dkb'],
  FR: ['bnp', 'crédit agricole', 'société générale', 'lcl', 'caisse d', 'crédit mutuel', 'la banque postale'],
  NL: ['ing', 'abn amro', 'rabobank', 'bunq', 'sns', 'asn'],
  BE: ['kbc', 'belfius', 'ing', 'bnp', 'argenta'],
  ES: ['santander', 'bbva', 'caixabank', 'sabadell', 'bankinter', 'ing'],
  IT: ['intesa', 'unicredit', 'poste', 'mps', 'banco bpm', 'fineco'],
  PT: ['caixa geral', 'millennium', 'santander', 'novo banco', 'bpi'],
  IE: ['aib', 'bank of ireland', 'permanent tsb', 'revolut', 'n26'],
  AT: ['erste', 'raiffeisen', 'bank austria', 'bawag', 'n26'],
  PL: ['pko', 'pekao', 'mbank', 'ing', 'santander', 'millennium'],
  LT: ['swedbank', 'seb', 'luminor', 'revolut', 'paysera', 'šiaulių', 'citadele'],
  LV: ['swedbank', 'seb', 'luminor', 'citadele', 'revolut'],
  EE: ['swedbank', 'seb', 'lhv', 'luminor', 'coop'],
  LU: ['bcee', 'bil', 'bgl', 'ing', 'post'],
  CZ: ['česká spořitelna', 'čsob', 'komerční', 'moneta', 'raiffeisen', 'air bank', 'fio'],
  SK: ['slovenská sporiteľňa', 'všeobecná', 'tatra', 'csob', 'unicredit', 'prima'],
  HU: ['otp', 'k&h', 'erste', 'mbh', 'raiffeisen', 'unicredit'],
  RO: ['banca transilvania', 'bcr', 'brd', 'ing', 'raiffeisen', 'unicredit'],
  BG: ['dsk', 'unicredit', 'ubb', 'fibank', 'postbank', 'raiffeisen'],
  HR: ['zagrebačka', 'privredna', 'erste', 'otp', 'raiffeisen', 'addiko'],
  SI: ['nlb', 'nova kbm', 'unicredit', 'sparkasse', 'intesa', 'abanka'],
  GR: ['national bank', 'piraeus', 'alpha', 'eurobank'],
  CY: ['bank of cyprus', 'hellenic', 'eurobank', 'astrobank'],
  MT: ['bank of valletta', 'hsbc', 'aps', 'revolut', 'bnf'],
  IS: ['landsbankinn', 'íslandsbanki', 'arion'],
}
// Banks that serve many countries. They fill the list when a country has few well-known names.
const EVERYWHERE = ['revolut', 'n26', 'wise', 'bunq', 'ing', 'santander', 'bnp', 'unicredit', 'nordea', 'swedbank', 'seb', 'danske', 'raiffeisen', 'erste', 'paysera']

export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  rateLimit(user.id, 'topup-banks', 20, 60_000)

  const asked = String(getQuery(event).country || '').toUpperCase()
  const fromIp = String(getHeader(event, 'x-vercel-ip-country') || getHeader(event, 'cf-ipcountry') || '').toUpperCase()
  const country = /^[A-Z]{2}$/.test(asked) ? asked : /^[A-Z]{2}$/.test(fromIp) ? fromIp : ''

  // Only Salt Edge can list banks. With another provider the customer chooses at the bank page.
  if (activeProvider() !== 'saltedge' || !country) {
    return { country, detected: fromIp, top: [], banks: [] }
  }

  let banks
  let seen
  try {
    const r = await listSaltEdgeBanks(country)
    banks = r.banks
    seen = r.seen
  } catch (err: any) {
    // The list is a convenience: without it the bank page still lets the customer choose.
    console.error('Bank list failed', country, err?.statusMessage)
    return { country, detected: fromIp, top: [], banks: [] }
  }

  const wanted = TOP[country] || []
  const rank = (name: string, list: string[]) => {
    const n = name.toLowerCase()
    return list.findIndex((w) => n.includes(w))
  }
  const top: typeof banks = []
  const add = (list: string[]) => {
    banks
      .map((b) => ({ b, r: rank(b.name, list) }))
      .filter((x) => x.r >= 0 && !top.includes(x.b))
      .sort((a, b) => a.r - b.r || a.b.name.localeCompare(b.b.name))
      .forEach((x) => { if (top.length < 8) top.push(x.b) })
  }
  add(wanted)
  if (top.length < 8) add(EVERYWHERE)
  // Still short (a small country): show the shortest names first, which are usually the best-known banks.
  if (top.length < 6) {
    ;[...banks].sort((a, b) => a.name.length - b.name.length || a.name.localeCompare(b.name)).forEach((b) => { if (top.length < 6 && !top.includes(b)) top.push(b) })
  }
  return { country, detected: fromIp, top, banks, seen }
})
