import { randomInt, randomUUID } from 'node:crypto'
import { rateLimit, requireUser } from '../../utils/auth'
import { createTopupRow, findSaltEdgeCustomer, getProfileRow, listBankAccounts, updateTopupRow } from '../../utils/db'
import { openBankingConfigured, providerReport, siteOrigin, startPayment } from '../../utils/openbanking'

// Starts a euro top-up from the user's own bank, using open banking. The payment
// goes to the user's own Bridge euro account, which turns it into USDC in their
// wallet. Mondo never holds the euros.
export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  rateLimit(user.id, 'topup-euro', 5, 60_000)

  const config = useRuntimeConfig()
  const max = Number(config.topupMaxEur) > 0 ? Number(config.topupMaxEur) : 50
  if (!openBankingConfigured()) {
    throw createError({ statusCode: 503, statusMessage: 'Open banking is not set up on the server yet' })
  }
  // If the site is switched to live but the active provider is a sandbox, stop here rather than send the customer to a pretend bank.
  const rep = providerReport()
  if (rep.liveSwitchOn && rep.sandbox) {
    console.error('[open banking] live is on but the active provider is a sandbox:', rep.provider, '-', rep.reason)
    throw createError({ statusCode: 503, statusMessage: `Live open banking is on, but ${rep.provider} is a sandbox (${rep.reason}). Check OPENBANKING_PROVIDER and the Salt Edge keys.` })
  }
  const b = (await readBody<{ amount?: unknown; provider?: unknown; country?: unknown }>(event)) || {}
  const amount = Math.round(Number(b.amount) * 100) / 100
  if (!Number.isFinite(amount) || amount < 1 || amount > max) {
    throw createError({
      statusCode: 400,
      statusMessage: `Enter an amount from 1 to ${max} EUR`,
    })
  }

  const account = (await listBankAccounts(user.id)).find((a) => a.currency === 'eur')
  if (!account) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Open your EUR bank account on the Bank page first',
    })
  }
  if (account.placeholder) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Create your wallet and connect it to your EUR account on the Bank page first',
    })
  }

  const ins = account.deposit_instructions || {}
  const text = (v: unknown) => (typeof v === 'string' ? v.trim() : '')
  const iban = text(ins.iban).replace(/\s+/g, '')
  // The name the customer's bank shows on the transaction. By default it is the account holder name
  // Bridge returns. TOPUP_RECIPIENT_NAME (set in Vercel) replaces it, for example with "Mondo".
  const shownName = (process.env.TOPUP_RECIPIENT_NAME || '').trim().slice(0, 70)
  const name = shownName || text(ins.account_holder_name)
  if (!iban || !name) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Your EUR account details are not complete yet. Open the Bank page and try again',
    })
  }
  const reference = text(ins.deposit_message) || text(ins.reference) || 'Mondo top-up'

  const id = randomUUID()
  // A short code for the Mondo payment link. No letters that look alike (0/O, 1/l).
  const alphabet = 'abcdefghjkmnpqrstuvwxyz23456789'
  const code = Array.from({ length: 8 }, () => alphabet[randomInt(alphabet.length)]).join('')
  await createTopupRow({
    id,
    user_id: user.id,
    currency: 'EUR',
    amount: amount.toFixed(2),
    status: 'waiting',
    code,
    webform_id: null,
    payment_id: null,
    error: null,
  })

  try {
    const profile = await getProfileRow(user.id)
    const payerName = text(profile?.display_name) || user.email.split('@')[0] || 'Mondo customer'
    const started = await startPayment(id, {
      amount,
      recipientName: name,
      iban,
      bic: text(ins.bic) || undefined,
      purpose: reference.slice(0, 140),
      payerName,
      payerEmail: user.email,
      origin: siteOrigin(event),
      userId: user.id,
      knownCustomerId: await findSaltEdgeCustomer(user.id).catch(() => ''),
      clientIp: getRequestIP(event, { xForwardedFor: true }) || '',
      providerCode: typeof b.provider === 'string' ? b.provider.trim() : undefined,
      country: typeof b.country === 'string' ? b.country.trim().toUpperCase() : undefined,
    })
    await updateTopupRow(id, { webform_id: started.webformId })
    return { id, code, expiresAt: started.expiresAt }
  } catch (err: any) {
    await updateTopupRow(id, {
      status: 'failed',
      error: String(err?.statusMessage || 'Could not start the payment').slice(0, 240),
    })
    throw err
  }
})
