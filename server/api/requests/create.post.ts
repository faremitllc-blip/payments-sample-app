import { rateLimit, requireUser } from '../../utils/auth'
import { getWalletRow } from '../../utils/db'
import { depositRows } from '../../../utils/bank'
import { listBankAccounts } from '../../utils/db'
import { getRates } from '../../utils/fx'
import { createRequest } from '../../utils/requests'
import { cleanNote } from '../../../utils/socialText'

// Creates a payment request link for the signed-in user's own wallet.
export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  rateLimit(user.id, 'request', 15, 60_000)
  const b = (await readBody<any>(event)) || {}
  if (!(await getWalletRow(user.id))) {
    throw createError({ statusCode: 404, statusMessage: 'Create your wallet first' })
  }
  let amount: number | null = null
  if (b.amount !== undefined && b.amount !== null && String(b.amount).trim() !== '') {
    const text = String(b.amount).trim()
    if (!/^\d+(\.\d{1,6})?$/.test(text) || Number(text) <= 0 || Number(text) > 100_000) {
      throw createError({ statusCode: 400, statusMessage: 'Enter an amount above 0, or leave it empty to let the payer choose' })
    }
    amount = Number(text)
  }
  // The amount may be asked for in a local currency. Mondo works out the USDC
  // at today's rate and fixes it in the link.
  let fiat: { currency: string; amount: number } | null = null
  const cur = typeof b.currency === 'string' ? b.currency.trim().toUpperCase() : 'USDC'
  if (amount !== null && cur !== 'USDC') {
    if (!/^[A-Z]{3}$/.test(cur)) throw createError({ statusCode: 400, statusMessage: 'Choose a currency from the list' })
    let rate = 1
    if (cur !== 'USD') {
      const rates = await getRates()
      rate = rates.rates[cur]
      if (!rate) throw createError({ statusCode: 400, statusMessage: `We do not have a rate for ${cur} right now` })
    }
    const usdc = Math.round((amount / rate) * 100) / 100
    if (usdc < 0.01 || usdc > 100_000) throw createError({ statusCode: 400, statusMessage: 'That amount is too small or too large' })
    fiat = { currency: cur, amount: Math.round(amount * 100) / 100 }
    amount = usdc
  }
  const note = typeof b.note === 'string' ? cleanNote(b.note).slice(0, 140) || null : null
  // Also let the payer pay by bank transfer into the requester's own USD or EUR account.
  let bankCurrency: 'USD' | 'EUR' | null = null
  if (b.bankTransfer === true) {
    if (cur !== 'USD' && cur !== 'EUR') throw createError({ statusCode: 400, statusMessage: 'Bank transfers can be requested in USD or EUR' })
    const accounts = await listBankAccounts(user.id)
    const mine = accounts.find((a) => String(a.currency).toUpperCase() === cur)
    if (!mine || !depositRows(mine.deposit_instructions as any).length) {
      throw createError({ statusCode: 400, statusMessage: `Open a ${cur} bank account first, then you can ask to be paid by bank transfer` })
    }
    bankCurrency = cur
  }
  const row = await createRequest(user.id, amount, note, fiat, bankCurrency)
  return { request: { id: row.id, code: row.code, amount: row.amount, note: row.note, status: row.status, fiatCurrency: row.fiat_currency ?? null, fiatAmount: row.fiat_amount ?? null, bankCurrency: row.bank_currency ?? null } }
})
