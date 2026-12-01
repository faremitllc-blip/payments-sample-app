import { requireUser } from '../utils/auth'
import { toActivityItems, withAchActivity, refreshWaitingAch } from '../utils/activity'
import { getBalances, isUsdc } from '../utils/circle'
import { allTransactions, allUsdcBalances } from '../utils/crosschain'
import { getWalletRow, listAchTopups } from '../utils/db'

// Everything the home screen needs in one trip: the wallet, its USDC balance
// and recent activity. The balance and activity are fetched at the same time.
export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  const wallet = await getWalletRow(user.id)
  if (!wallet) {
    return { wallet: null, usdc: '0', mainUsdc: '0', balances: [], transactions: [] }
  }

  const [balances, items, all, ach] = await Promise.all([
    getBalances(wallet.circle_wallet_id),
    allTransactions(user.id, wallet),
    allUsdcBalances(user.id, wallet),
    listAchTopups(user.id).then(refreshWaitingAch).catch(() => []), // bank top-ups are a bonus: never block the home screen
  ])
  const usdc = balances.find(isUsdc)

  return {
    wallet: { address: wallet.address, blockchain: wallet.blockchain },
    // Total across every network wallet. Sending still uses the main wallet only.
    usdc: all.total,
    mainUsdc: usdc ? usdc.amount : '0',
    balances: all.wallets,
    transactions: withAchActivity(toActivityItems(items), ach),
  }
})
