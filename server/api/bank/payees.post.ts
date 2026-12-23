import { rateLimit, requireUser } from '../../utils/auth'
import { requireApprovedCustomer } from '../../utils/bank'
import { bridgeRequest } from '../../utils/bridge'
import { uuidFromSeed } from '../../utils/circle'
import { dbRequest } from '../../utils/db'
import { audit } from '../../utils/compliance'
import { payeeView, q, type PayeeRow } from '../../utils/bankPayout'
import {
  cleanIban, digits, maskLast4, SEPA_COUNTRIES, validBic, validIban, validRoutingNumber, validUsAccountNumber,
} from '../../../utils/bankPayoutRules'

const clean = (v: unknown, max: number) =>
  typeof v === 'string' ? v.replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, max) : ''
const bad = (msg: string) => createError({ statusCode: 400, statusMessage: msg })

// Saves (or removes) a bank account the person can send money to.
export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  rateLimit(user.id, 'bank-payee', 10, 60_000)
  const b = (await readBody<any>(event)) || {}

  if (b.action === 'delete') {
    const id = clean(b.id, 60)
    const rows = await dbRequest<PayeeRow[]>(`bank_payees?id=eq.${q(id)}&user_id=eq.${q(user.id)}&select=*&limit=1`)
    if (!rows[0]) throw createError({ statusCode: 404, statusMessage: 'Bank account not found' })
    await dbRequest(`bank_payees?id=eq.${q(id)}&user_id=eq.${q(user.id)}`, { method: 'DELETE' })
    await audit(user.id, 'bank.payee_removed', { subject: `bank:${rows[0].last4}`, detail: { currency: rows[0].currency } })
    return { ok: true }
  }

  const { status } = await requireApprovedCustomer(user.id)

  const currency = b.currency === 'eur' ? 'eur' : b.currency === 'usd' ? 'usd' : ''
  if (!currency) throw bad('Choose US dollar or euro')
  const label = clean(b.label, 40)
  const ownerName = clean(b.ownerName, 80)
  if (!label) throw bad('Give this bank account a short name, like "Mum’s account"')
  if (ownerName.split(/\s+/).length < 2) throw bad('Enter the account holder’s full name, exactly as the bank has it')

  const street = clean(b.street, 80)
  const city = clean(b.city, 60)
  const postal = clean(b.postalCode, 20)
  const stateCode = clean(b.state, 40)
  if (!street || !city || !postal) throw bad('Enter the account holder’s address: street, city and postal code')

  const [first, ...rest] = ownerName.split(/\s+/)
  let body: Record<string, unknown>
  let last4 = ''

  if (currency === 'usd') {
    const routing = String(b.routingNumber ?? '').replace(/\s/g, '')
    const account = String(b.accountNumber ?? '').replace(/\s/g, '')
    if (!validRoutingNumber(routing)) throw bad('That routing number does not look right. It has 9 digits.')
    if (!validUsAccountNumber(account)) throw bad('That account number does not look right. It has 4 to 17 digits.')
    if (!stateCode) throw bad('Enter the state')
    last4 = maskLast4(digits(account))
    body = {
      currency: 'usd',
      account_type: 'us',
      account_name: label,
      account_owner_name: ownerName,
      account_owner_type: 'individual',
      first_name: first,
      last_name: rest.join(' '),
      active: true,
      account: { account_number: account, routing_number: routing, checking_or_savings: b.kind === 'savings' ? 'savings' : 'checking' },
      address: { street_line_1: street, city, state: stateCode, postal_code: postal, country: 'USA' },
    }
  } else {
    const iban = cleanIban(b.iban)
    const bic = String(b.bic ?? '').trim().toUpperCase()
    const country = SEPA_COUNTRIES.find((c) => c.code === b.country)
    if (!country) throw bad('Choose the country of the account')
    if (!validIban(iban)) throw bad('That IBAN does not look right. Check it and try again.')
    if (!validBic(bic)) throw bad('Enter the bank’s BIC (also called SWIFT code)')
    last4 = maskLast4(iban)
    body = {
      currency: 'eur',
      account_type: 'iban',
      account_name: label,
      account_owner_name: ownerName,
      account_owner_type: 'individual',
      first_name: first,
      last_name: rest.join(' '),
      active: true,
      iban: { account_number: iban, bic, country: country.code },
      address: { street_line_1: street, city, postal_code: postal, country: country.code, ...(stateCode ? { state: stateCode } : {}) },
    }
  }

  const made = await bridgeRequest<{ id: string; bank_name?: string }>(
    `/customers/${q(status.customerId)}/external_accounts`,
    { method: 'POST', body, idempotencyKey: uuidFromSeed(`payee:${user.id}:${currency}:${last4}:${ownerName}`) },
  )

  const row = (
    await dbRequest<PayeeRow[]>('bank_payees?select=*', {
      method: 'POST',
      prefer: 'return=representation',
      body: { user_id: user.id, label, currency, bridge_external_id: made.id, bank_name: made.bank_name || null, last4, owner_name: ownerName },
    })
  )[0]
  await audit(user.id, 'bank.payee_added', { subject: `bank:${last4}`, detail: { currency } })
  return { payee: payeeView(row) }
})
