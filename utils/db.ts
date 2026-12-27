import { memoDelete, memoGet, memoSet } from './memo'

/**
 * Minimal Supabase database access over its REST API (PostgREST), using the
 * service role key. The key only exists on the server. The tables have row
 * level security switched on with no policies, so browsers cannot read them
 * directly; they go through the routes in server/api instead.
 */

export interface WalletRow {
  user_id: string
  circle_wallet_id: string
  address: string
  blockchain: string
  created_at?: string
}

export interface NetworkWalletRow {
  user_id: string
  blockchain: string
  circle_wallet_id: string
  address: string
  created_at?: string
}

export interface BridgeTransferRow {
  id: string
  user_id: string
  from_chain: string
  to_chain: string
  amount: string
  status: string
  steps: unknown
  result?: unknown
  error?: string | null
  created_at?: string
  updated_at?: string
}

export interface BankCustomerRow {
  user_id: string
  kyc_link_id: string
  customer_id: string | null
  customer_type: string
  created_at?: string
}

export interface BankAccountRow {
  user_id: string
  currency: string
  bridge_account_id: string
  deposit_instructions: Record<string, unknown>
  /** True for test accounts opened before the user had a wallet. */
  placeholder?: boolean
  created_at?: string
}

interface DbOptions {
  method?: 'GET' | 'POST' | 'PATCH' | 'DELETE'
  body?: Record<string, unknown>
  prefer?: string
}

export async function dbRequest<T>(
  path: string,
  options: DbOptions = {},
): Promise<T> {
  const config = useRuntimeConfig()
  const baseUrl = String(config.public.supabaseUrl || '')
  const serviceKey = String(config.supabaseServiceRoleKey || '')

  if (!baseUrl || !serviceKey) {
    throw createError({
      statusCode: 500,
      statusMessage: 'The database is not configured on the server',
    })
  }

  const headers: Record<string, string> = {
    apikey: serviceKey,
    Authorization: `Bearer ${serviceKey}`,
    'Content-Type': 'application/json',
  }
  if (options.prefer) {
    headers.Prefer = options.prefer
  }

  try {
    return await $fetch<any>(`${baseUrl}/rest/v1/${path}`, {
      method: options.method || 'GET',
      headers,
      body: options.body,
    })
  } catch (err: any) {
    console.error('Database request failed', path, err?.statusCode, err?.data)
    // A missing table means a setup SQL file has not been run yet. Say so,
    // instead of a vague failure, so the fix is obvious.
    const code = String(err?.data?.code || '')
    if (code === 'PGRST205' || code === '42P01') {
      const table = path.split('?')[0]
      throw createError({
        statusCode: 503,
        statusMessage: `The "${table}" table is missing. Run the latest SQL file from the supabase folder in the Supabase SQL Editor`,
        data: { missingTable: table },
      })
    }
    throw createError({
      statusCode: 502,
      statusMessage: 'The database request failed',
    })
  }
}

// A wallet never changes once it exists, so a found wallet is remembered for a
// couple of minutes. "No wallet yet" is never remembered.
export async function getWalletRow(userId: string): Promise<WalletRow | null> {
  const key = `wallet:${userId}`
  const cached = memoGet<WalletRow>(key)
  if (cached) {
    return cached
  }
  const rows = await dbRequest<WalletRow[]>(
    `wallets?user_id=eq.${encodeURIComponent(userId)}&select=*&limit=1`,
  )
  if (rows.length === 0) {
    return null
  }
  memoSet(key, rows[0], 120_000)
  return rows[0]
}

export async function saveWalletRow(row: WalletRow): Promise<WalletRow> {
  const rows = await dbRequest<WalletRow[]>('wallets', {
    method: 'POST',
    body: { ...row },
    prefer: 'resolution=ignore-duplicates,return=representation',
  })
  if (rows.length > 0) {
    memoDelete(`wallet:${row.user_id}`)
    return rows[0]
  }
  // Another request saved a wallet for this user first. Use that one.
  const existing = await getWalletRow(row.user_id)
  if (!existing) {
    throw createError({
      statusCode: 500,
      statusMessage: 'Could not save the wallet',
    })
  }
  return existing
}

export async function getSetting(key: string): Promise<string | null> {
  const rows = await dbRequest<Array<{ key: string; value: string }>>(
    `app_settings?key=eq.${encodeURIComponent(key)}&select=key,value&limit=1`,
  )
  return rows.length > 0 ? rows[0].value : null
}

export async function saveSetting(key: string, value: string): Promise<void> {
  await dbRequest<unknown>('app_settings', {
    method: 'POST',
    body: { key, value },
    prefer: 'resolution=ignore-duplicates,return=minimal',
  })
}

export async function getBankCustomer(
  userId: string,
): Promise<BankCustomerRow | null> {
  const rows = await dbRequest<BankCustomerRow[]>(
    `bank_customers?user_id=eq.${encodeURIComponent(userId)}&select=*&limit=1`,
  )
  return rows.length > 0 ? rows[0] : null
}

export async function saveBankCustomer(
  row: BankCustomerRow,
): Promise<BankCustomerRow> {
  const rows = await dbRequest<BankCustomerRow[]>('bank_customers', {
    method: 'POST',
    body: { ...row },
    prefer: 'resolution=ignore-duplicates,return=representation',
  })
  if (rows.length > 0) {
    return rows[0]
  }
  const existing = await getBankCustomer(row.user_id)
  if (!existing) {
    throw createError({
      statusCode: 500,
      statusMessage: 'Could not save the verification',
    })
  }
  return existing
}

export async function setBankCustomerId(
  userId: string,
  customerId: string,
): Promise<void> {
  await dbRequest<unknown>(
    `bank_customers?user_id=eq.${encodeURIComponent(userId)}`,
    {
      method: 'PATCH',
      body: { customer_id: customerId },
      prefer: 'return=minimal',
    },
  )
}

export async function listBankAccounts(
  userId: string,
): Promise<BankAccountRow[]> {
  return await dbRequest<BankAccountRow[]>(
    `bank_accounts?user_id=eq.${encodeURIComponent(userId)}&select=*&order=created_at.asc`,
  )
}

export async function markBankAccountConnected(
  userId: string,
  currency: string,
): Promise<void> {
  await dbRequest<unknown>(
    `bank_accounts?user_id=eq.${encodeURIComponent(userId)}&currency=eq.${encodeURIComponent(currency)}`,
    {
      method: 'PATCH',
      body: { placeholder: false },
      prefer: 'return=minimal',
    },
  )
}

export async function saveBankAccount(
  row: BankAccountRow,
): Promise<BankAccountRow> {
  const { placeholder, ...rest } = row
  const rows = await dbRequest<BankAccountRow[]>('bank_accounts', {
    method: 'POST',
    body: placeholder ? { ...rest, placeholder: true } : { ...rest },
    prefer: 'resolution=ignore-duplicates,return=representation',
  })
  if (rows.length > 0) {
    return rows[0]
  }
  const existing = (await listBankAccounts(row.user_id)).find(
    (a) => a.currency === row.currency,
  )
  if (!existing) {
    throw createError({
      statusCode: 500,
      statusMessage: 'Could not save the bank account',
    })
  }
  return existing
}

export interface ProfileRow {
  user_id: string
  display_name: string | null
  avatar: string | null
  updated_at?: string
}

export async function getProfileRow(userId: string): Promise<ProfileRow | null> {
  try {
    const rows = await dbRequest<ProfileRow[]>(
      `profiles?user_id=eq.${encodeURIComponent(userId)}&select=*&limit=1`,
    )
    return rows.length > 0 ? rows[0] : null
  } catch (err: any) {
    // Until add-profiles.sql has been run, the app still works without a profile.
    if (err?.data?.missingTable === 'profiles') {
      return null
    }
    throw err
  }
}

/** Saves only the fields given, leaving the others as they were. */
export async function saveProfileRow(
  userId: string,
  fields: { display_name?: string | null; avatar?: string | null },
): Promise<ProfileRow> {
  const rows = await dbRequest<ProfileRow[]>('profiles?on_conflict=user_id', {
    method: 'POST',
    body: { user_id: userId, ...fields, updated_at: new Date().toISOString() },
    prefer: 'resolution=merge-duplicates,return=representation',
  })
  if (rows.length === 0) {
    throw createError({ statusCode: 500, statusMessage: 'Could not save your profile' })
  }
  return rows[0]
}

// ---- Wallets on other networks, and bridge transfers ----

export async function listNetworkWallets(userId: string): Promise<NetworkWalletRow[]> {
  return await dbRequest<NetworkWalletRow[]>(
    `network_wallets?user_id=eq.${encodeURIComponent(userId)}&select=*`,
  )
}

export async function saveNetworkWallet(
  row: NetworkWalletRow,
): Promise<NetworkWalletRow> {
  const rows = await dbRequest<NetworkWalletRow[]>('network_wallets', {
    method: 'POST',
    body: { ...row },
    prefer: 'resolution=ignore-duplicates,return=representation',
  })
  if (rows.length > 0) {
    return rows[0]
  }
  const existing = (await listNetworkWallets(row.user_id)).find(
    (w) => w.blockchain === row.blockchain,
  )
  if (!existing) {
    throw createError({
      statusCode: 500,
      statusMessage: 'Could not save the wallet',
    })
  }
  return existing
}

/** Returns the new row, or null when a transfer with this id already exists. */
export async function createBridgeTransfer(
  row: BridgeTransferRow,
): Promise<BridgeTransferRow | null> {
  const rows = await dbRequest<BridgeTransferRow[]>('bridge_transfers', {
    method: 'POST',
    body: { ...row },
    prefer: 'resolution=ignore-duplicates,return=representation',
  })
  return rows.length > 0 ? rows[0] : null
}

export async function getBridgeTransfer(
  userId: string,
  id: string,
): Promise<BridgeTransferRow | null> {
  const rows = await dbRequest<BridgeTransferRow[]>(
    `bridge_transfers?id=eq.${encodeURIComponent(id)}&user_id=eq.${encodeURIComponent(userId)}&select=*&limit=1`,
  )
  return rows.length > 0 ? rows[0] : null
}

export async function listBridgeTransfers(
  userId: string,
  limit = 20,
): Promise<BridgeTransferRow[]> {
  return await dbRequest<BridgeTransferRow[]>(
    `bridge_transfers?user_id=eq.${encodeURIComponent(userId)}&select=id,user_id,from_chain,to_chain,amount,status,steps,result,error,created_at,updated_at&order=created_at.desc&limit=${limit}`,
  )
}

export async function updateBridgeTransfer(
  id: string,
  patch: Partial<Pick<BridgeTransferRow, 'status' | 'steps' | 'result' | 'error'>>,
): Promise<void> {
  await dbRequest<unknown>(`bridge_transfers?id=eq.${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: { ...patch, updated_at: new Date().toISOString() },
    prefer: 'return=minimal',
  })
}

export async function getBridgeTransferResult(
  userId: string,
  id: string,
): Promise<unknown> {
  const rows = await dbRequest<Array<{ result?: unknown }>>(
    `bridge_transfers?id=eq.${encodeURIComponent(id)}&user_id=eq.${encodeURIComponent(userId)}&select=result&limit=1`,
  )
  return rows.length > 0 ? rows[0].result : null
}

// ---- Pooled property investments ----

export interface PropertyRow {
  id: string
  onchain_id: number | string
  title: string
  location: string
  description: string
  image_url: string
  expected_return: string
  min_invest_usdc: number | string
  max_invest_usdc?: number | string | null
  property_price_usdc?: number | string | null
  images?: string[] | null
  stage?: string | null
  stage_log?: Array<{ stage: string; at: string; note: string }> | null
  created_at?: string
}

export interface PropertyInvestmentRow {
  id: string
  user_id: string
  property_id: string
  amount: string
  status: string
  state: unknown
  error?: string | null
  created_at?: string
  updated_at?: string
}

export async function listProperties(): Promise<PropertyRow[]> {
  return await dbRequest<PropertyRow[]>('properties?select=*&order=created_at.desc&limit=100')
}

export async function getProperty(id: string): Promise<PropertyRow | null> {
  const rows = await dbRequest<PropertyRow[]>(
    `properties?id=eq.${encodeURIComponent(id)}&select=*&limit=1`,
  )
  return rows.length > 0 ? rows[0] : null
}

/** Returns the new row, or null when that on-chain id is already listed. */
export async function createPropertyRow(
  row: Omit<PropertyRow, 'id' | 'created_at'>,
): Promise<PropertyRow | null> {
  const rows = await dbRequest<PropertyRow[]>('properties', {
    method: 'POST',
    body: { ...row },
    prefer: 'resolution=ignore-duplicates,return=representation',
  })
  return rows.length > 0 ? rows[0] : null
}

export async function updatePropertyRow(
  id: string,
  patch: Partial<Omit<PropertyRow, 'id' | 'created_at' | 'onchain_id'>>,
): Promise<PropertyRow | null> {
  const rows = await dbRequest<PropertyRow[]>(`properties?id=eq.${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: { ...patch },
    prefer: 'return=representation',
  })
  return rows.length > 0 ? rows[0] : null
}

export async function countInvestmentsForProperty(propertyId: string): Promise<number> {
  const rows = await dbRequest<Array<{ id: string }>>(
    `property_investments?property_id=eq.${encodeURIComponent(propertyId)}&select=id&limit=1`,
  )
  return rows.length
}

export async function deletePropertyRow(id: string): Promise<void> {
  await dbRequest<unknown>(`properties?id=eq.${encodeURIComponent(id)}`, { method: 'DELETE' })
}

/** Uploads a photo to the public bucket and returns its public link. */
export async function uploadPropertyImage(name: string, bytes: Buffer, type: string): Promise<string> {
  const config = useRuntimeConfig()
  const baseUrl = String(config.public.supabaseUrl || '')
  const serviceKey = String(config.supabaseServiceRoleKey || '')
  if (!baseUrl || !serviceKey) {
    throw createError({ statusCode: 500, statusMessage: 'The database is not configured on the server' })
  }
  try {
    await $fetch(`${baseUrl}/storage/v1/object/property-images/${name}`, {
      method: 'POST',
      headers: { apikey: serviceKey, Authorization: `Bearer ${serviceKey}`, 'Content-Type': type },
      body: bytes,
    })
  } catch (err: any) {
    console.error('Photo upload failed', err?.statusCode, err?.data)
    const msg = String(err?.data?.message || err?.data?.error || '')
    throw createError({
      statusCode: 502,
      statusMessage: /bucket/i.test(msg)
        ? 'The photo storage is not set up yet. Run add-property-media.sql in the Supabase SQL Editor'
        : 'The photo could not be saved',
    })
  }
  return `${baseUrl}/storage/v1/object/public/property-images/${name}`
}

/** Best effort: removes a photo we stored. Links from elsewhere are ignored. */
export async function removePropertyImage(url: string): Promise<void> {
  const config = useRuntimeConfig()
  const baseUrl = String(config.public.supabaseUrl || '')
  const serviceKey = String(config.supabaseServiceRoleKey || '')
  const prefix = `${baseUrl}/storage/v1/object/public/property-images/`
  if (!baseUrl || !serviceKey || !url.startsWith(prefix)) return
  const name = url.slice(prefix.length)
  if (!/^[0-9a-f-]{36}\.(jpg|png|webp)$/i.test(name)) return
  try {
    await $fetch(`${baseUrl}/storage/v1/object/property-images/${name}`, {
      method: 'DELETE',
      headers: { apikey: serviceKey, Authorization: `Bearer ${serviceKey}` },
    })
  } catch {
    // The listing is already updated; a leftover file is harmless.
  }
}

export interface TopupRow {
  id: string
  user_id: string
  currency: string
  amount: number | string
  status: string
  code?: string | null
  webform_id: string | null
  payment_id: string | null
  error: string | null
  /** 'card' for getMondo card payments; empty for open banking. */
  method?: string | null
  usdc_amount?: number | string | null
  usdc_tx?: string | null
  created_at?: string
  updated_at?: string
}

export async function createTopupRow(
  row: Omit<TopupRow, 'created_at' | 'updated_at'>,
): Promise<void> {
  await dbRequest<unknown>('topups', { method: 'POST', body: { ...row } })
}

export async function getTopupRow(userId: string, id: string): Promise<TopupRow | null> {
  const rows = await dbRequest<TopupRow[]>(
    `topups?id=eq.${encodeURIComponent(id)}&user_id=eq.${encodeURIComponent(userId)}&select=*`,
  )
  return rows.length > 0 ? rows[0] : null
}

export async function getTopupByCode(userId: string, code: string): Promise<TopupRow | null> {
  const rows = await dbRequest<TopupRow[]>(
    `topups?code=eq.${encodeURIComponent(code)}&user_id=eq.${encodeURIComponent(userId)}&select=*`,
  )
  return rows.length > 0 ? rows[0] : null
}

export async function updateTopupRow(
  id: string,
  patch: Partial<Pick<TopupRow, 'status' | 'webform_id' | 'payment_id' | 'error' | 'usdc_amount' | 'usdc_tx'>>,
): Promise<void> {
  await dbRequest<unknown>(`topups?id=eq.${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: { ...patch, updated_at: new Date().toISOString() },
  })
}

export async function createInvestmentRow(
  row: Omit<PropertyInvestmentRow, 'created_at' | 'updated_at'>,
): Promise<PropertyInvestmentRow | null> {
  const rows = await dbRequest<PropertyInvestmentRow[]>('property_investments', {
    method: 'POST',
    body: { ...row },
    prefer: 'resolution=ignore-duplicates,return=representation',
  })
  return rows.length > 0 ? rows[0] : null
}

export async function getInvestmentRow(
  userId: string,
  id: string,
): Promise<PropertyInvestmentRow | null> {
  const rows = await dbRequest<PropertyInvestmentRow[]>(
    `property_investments?id=eq.${encodeURIComponent(id)}&user_id=eq.${encodeURIComponent(userId)}&select=*&limit=1`,
  )
  return rows.length > 0 ? rows[0] : null
}

export async function listInvestmentRows(
  userId: string,
  propertyId?: string,
): Promise<PropertyInvestmentRow[]> {
  const filter = propertyId ? `&property_id=eq.${encodeURIComponent(propertyId)}` : ''
  return await dbRequest<PropertyInvestmentRow[]>(
    `property_investments?user_id=eq.${encodeURIComponent(userId)}${filter}&select=*&order=created_at.desc&limit=50`,
  )
}

export async function updateInvestmentRow(
  id: string,
  patch: Partial<Pick<PropertyInvestmentRow, 'status' | 'state' | 'error'>>,
): Promise<void> {
  await dbRequest<unknown>(`property_investments?id=eq.${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: { ...patch, updated_at: new Date().toISOString() },
    prefer: 'return=minimal',
  })
}

export interface PocketRow {
  user_id: string
  currency: string
  usdc: number | string
  updated_at?: string
}

/** The USDC a user has set aside in each currency wallet. */
export async function listPocketRows(userId: string): Promise<PocketRow[]> {
  return await dbRequest<PocketRow[]>(
    `currency_pockets?user_id=eq.${encodeURIComponent(userId)}&select=*`,
  )
}

export async function savePocketRow(userId: string, currency: string, usdc: number): Promise<void> {
  await dbRequest<unknown>('currency_pockets?on_conflict=user_id,currency', {
    method: 'POST',
    body: { user_id: userId, currency, usdc, updated_at: new Date().toISOString() },
    prefer: 'resolution=merge-duplicates,return=minimal',
  })
}

export async function logPocketMove(row: {
  user_id: string
  currency: string
  direction: 'in' | 'out'
  source: string
  usdc: number
}): Promise<void> {
  await dbRequest<unknown>('pocket_moves', { method: 'POST', body: { ...row } })
}

/** The user's top-up for a TrueLayer payment id, or their latest top-up when no id is given. */
export async function findTopupForReturn(userId: string, paymentId: string): Promise<TopupRow | null> {
  const filter = /^[0-9a-zA-Z-]{8,64}$/.test(paymentId)
    ? `&webform_id=like.${encodeURIComponent(`tl:${paymentId}:*`)}`
    : ''
  const rows = await dbRequest<TopupRow[]>(
    `topups?user_id=eq.${encodeURIComponent(userId)}${filter}&select=*&order=created_at.desc&limit=1`,
  )
  return rows.length > 0 ? rows[0] : null
}

/** The Salt Edge customer made for this user's earlier top-up, if there was one. */
export async function findSaltEdgeCustomer(userId: string): Promise<string> {
  const rows = await dbRequest<TopupRow[]>(
    `topups?user_id=eq.${encodeURIComponent(userId)}&webform_id=like.${encodeURIComponent('se:*')}` +
      `&select=webform_id&order=created_at.desc&limit=1`,
  )
  const stored = rows.length > 0 ? String(rows[0].webform_id || '') : ''
  return stored.split(':')[3] || ''
}

/** The user's bank (ACH) top-ups, newest first. */
export async function listAchTopups(userId: string, limit = 30): Promise<TopupRow[]> {
  return dbRequest<TopupRow[]>(
    `topups?user_id=eq.${encodeURIComponent(userId)}&webform_id=like.${encodeURIComponent('ow:*')}` +
      `&select=*&order=created_at.desc&limit=${limit}`,
  )
}

/** The top-up that belongs to a bank-service transfer reference such as "ow:<transfer uuid>". */
export async function findTopupByRef(ref: string): Promise<TopupRow | null> {
  const rows = await dbRequest<TopupRow[]>(`topups?webform_id=eq.${encodeURIComponent(ref)}&select=*&limit=1`)
  return rows.length > 0 ? rows[0] : null
}

export async function getTopupById(id: string): Promise<TopupRow | null> {
  const rows = await dbRequest<TopupRow[]>(`topups?id=eq.${encodeURIComponent(id)}&select=*`)
  return rows.length > 0 ? rows[0] : null
}

/** The user's card top-up for a getMondo session id. */
export async function getTopupBySession(userId: string, sessionId: string): Promise<TopupRow | null> {
  const rows = await dbRequest<TopupRow[]>(
    `topups?webform_id=eq.${encodeURIComponent(`gm:${sessionId}`)}&user_id=eq.${encodeURIComponent(userId)}&select=*`,
  )
  return rows.length > 0 ? rows[0] : null
}

/**
 * Moves a top-up from one status to the next only if it is still in the first one.
 * Returns true for the one caller that wins, so money is never sent twice.
 */
export async function claimTopup(
  id: string,
  from: string,
  to: string,
  patch: { error?: string | null } = {},
): Promise<boolean> {
  const rows = await dbRequest<TopupRow[]>(
    `topups?id=eq.${encodeURIComponent(id)}&status=eq.${encodeURIComponent(from)}`,
    {
      method: 'PATCH',
      body: { status: to, updated_at: new Date().toISOString(), ...patch },
      prefer: 'return=representation',
    },
  )
  return Array.isArray(rows) && rows.length > 0
}

/** The OwlPay Harbor customer made for this user (US bank (ACH) top-ups). */
export async function getAchCustomer(userId: string): Promise<string> {
  const rows = await dbRequest<{ customer_uuid: string }[]>(
    `ach_customers?user_id=eq.${encodeURIComponent(userId)}&select=customer_uuid&limit=1`,
  )
  return rows.length > 0 ? String(rows[0].customer_uuid) : ''
}

export async function saveAchCustomer(userId: string, customerUuid: string): Promise<void> {
  await dbRequest<unknown>('ach_customers?on_conflict=user_id', {
    method: 'POST',
    body: { user_id: userId, customer_uuid: customerUuid },
    prefer: 'resolution=merge-duplicates,return=minimal',
  })
}

// ---- Compliance: audit trail and saved recipients ----

export interface RecipientRow {
  id: string
  user_id: string
  label: string
  address: string
  created_at?: string
}

/** Adds one row to the audit trail. Rows can never be changed afterwards. */
export async function insertAuditRow(row: {
  user_id: string | null
  action: string
  subject?: string | null
  amount?: number | null
  detail?: Record<string, unknown>
}): Promise<void> {
  await dbRequest('audit_log', {
    method: 'POST',
    body: { ...row, detail: row.detail || {} },
    prefer: 'return=minimal',
  })
}

/** Total USDC for one action since a time, e.g. what a user has sent in the last 24 hours. */
export async function sumAuditAmount(
  userId: string,
  action: string,
  sinceIso: string,
): Promise<number> {
  const rows = await dbRequest<Array<{ amount: number | string | null }>>(
    `audit_log?user_id=eq.${encodeURIComponent(userId)}&action=eq.${encodeURIComponent(action)}` +
      `&created_at=gte.${encodeURIComponent(sinceIso)}&select=amount&limit=1000`,
  )
  return rows.reduce((sum, r) => sum + (Number(r.amount) || 0), 0)
}

export async function listRecipients(userId: string): Promise<RecipientRow[]> {
  return await dbRequest<RecipientRow[]>(
    `recipients?user_id=eq.${encodeURIComponent(userId)}&select=*&order=created_at.desc&limit=100`,
  )
}

export async function saveRecipient(
  userId: string,
  label: string,
  address: string,
): Promise<RecipientRow> {
  const rows = await dbRequest<RecipientRow[]>('recipients?on_conflict=user_id,address', {
    method: 'POST',
    body: { user_id: userId, label, address },
    prefer: 'resolution=merge-duplicates,return=representation',
  })
  return rows[0]
}

export async function deleteRecipient(userId: string, id: string): Promise<void> {
  await dbRequest(
    `recipients?id=eq.${encodeURIComponent(id)}&user_id=eq.${encodeURIComponent(userId)}`,
    { method: 'DELETE' },
  )
}
