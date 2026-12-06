import { requireUser } from '../../utils/auth'
import { getProperty, listInvestmentRows, listProperties } from '../../utils/db'
import { investSteps, effectiveMax, isAdminEmail, microToUsdc, readInvestState } from '../../utils/propertiesRules'
import { poolSettings, poolWallet, readPosition, readSummary, usdcBalance } from '../../utils/properties'

// One property: its description, funding progress, and the signed-in user's position.
export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  const id = String(getRouterParam(event, 'id') || '')
  if (!/^[0-9a-f-]{36}$/i.test(id)) {
    throw createError({ statusCode: 404, statusMessage: `Property id looks wrong (${id.slice(0, 40)})` })
  }
  const pool = poolSettings()
  const property = await getProperty(id)
  if (!property) {
    // Say what the database holds, so a mismatch is obvious.
    const all = await listProperties().catch(() => [])
    const inList = all.some((r) => r.id === id)
    throw createError({
      statusCode: 404,
      statusMessage: `Property not found in the database (id ${id.slice(0, 8)}, ${all.length} properties stored, in list: ${inList ? 'yes' : 'no'})`,
    })
  }

  const wallet = await poolWallet(user.id, pool)
  const [summary, position, balance, investments] = await Promise.all([
    readSummary(pool, property.onchain_id),
    wallet ? readPosition(pool, property.onchain_id, wallet.address).catch(() => null) : null,
    wallet ? usdcBalance(wallet.circleWalletId).catch(() => null) : null,
    listInvestmentRows(user.id, property.id),
  ])

  const target = BigInt(summary.target)
  const raised = BigInt(summary.raised)
  return {
    admin: isAdminEmail(useRuntimeConfig().adminEmails, user.email),
    property: {
      id: property.id,
      title: property.title,
      location: property.location,
      description: property.description,
      imageUrl: (property.images && property.images[0]) || property.image_url,
      images: property.images && property.images.length ? property.images : property.image_url ? [property.image_url] : [],
      stage: property.stage || '',
      stageLog: property.stage_log || [],
      expectedReturn: property.expected_return,
      minInvestUsdc: Number(property.min_invest_usdc),
      maxInvestUsdc: effectiveMax(property.max_invest_usdc, pool.maxInvestUsdc),
      maxInvestSetting: property.max_invest_usdc ? Number(property.max_invest_usdc) : null,
      propertyPriceUsdc: property.property_price_usdc ? Number(property.property_price_usdc) : null,
    },
    chain: {
      status: summary.status,
      target: microToUsdc(summary.target),
      raised: microToUsdc(summary.raised),
      remaining: microToUsdc(target > raised ? target - raised : BigInt(0)),
      deadline: summary.deadline,
      released: summary.released,
      distributed: microToUsdc(summary.distributed),
    },
    pool: {
      chain: pool.chain,
      chainLabel: pool.chainLabel,
      address: pool.address,
      maxCeilingUsdc: pool.maxInvestUsdc,
      live: pool.live,
    },
    wallet: wallet ? { address: wallet.address, balanceUsdc: balance } : null,
    position: position
      ? {
          invested: microToUsdc(position.invested),
          claimable: microToUsdc(position.claimable),
          claimed: microToUsdc(position.claimed),
        }
      : null,
    investments: investments.map((i) => ({
      id: i.id,
      amount: i.amount,
      status: i.status,
      error: i.error || null,
      steps: investSteps(readInvestState(i.state)),
      createdAt: i.created_at,
    })),
  }
})
