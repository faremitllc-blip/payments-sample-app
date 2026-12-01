import { requireUser } from '../utils/auth'
import { toActivityItems, withAchActivity, refreshWaitingAch } from '../utils/activity'
import { allTransactions } from '../utils/crosschain'
import { getWalletRow, listAchTopups } from '../utils/db'

// Recent activity (sent and received) across all of the signed-in user's wallets.
export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  const wallet = await getWalletRow(user.id)
  if (!wallet) {
    return { transactions: [] }
  }

  const [items, ach] = await Promise.all([
    allTransactions(user.id, wallet),
    listAchTopups(user.id).then(refreshWaitingAch).catch(() => []),
  ])
  return { transactions: withAchActivity(toActivityItems(items), ach) }
})
