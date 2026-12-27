import { requireUser } from '../utils/auth'
import { listRecipients } from '../utils/db'

export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  try {
    const rows = await listRecipients(user.id)
    return { recipients: rows.map((r) => ({ id: r.id, label: r.label, address: r.address })) }
  } catch (err: any) {
    // Before add-compliance.sql is run, the address book is simply empty.
    if (err?.data?.missingTable) return { recipients: [], setup: true }
    throw err
  }
})
