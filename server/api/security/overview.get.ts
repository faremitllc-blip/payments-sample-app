import { requireUser } from '../../utils/auth'
import { dbRequest } from '../../utils/db'
import { getSecurity, listPasskeys, missing } from '../../utils/security'

const q = encodeURIComponent

// Everything the Security page shows, in one call.
export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  const { row, setup } = await getSecurity(user.id)
  const passkeys = (await listPasskeys(user.id)).map((p) => ({ id: p.id, label: p.label, createdAt: p.created_at }))

  let guardians: any[] = []
  let guardianOf: any[] = []
  let recovery: any = null
  let toApprove: any[] = []
  try {
    guardians = await dbRequest<any[]>(`guardians?user_id=eq.${q(user.id)}&select=id,email,label,status,created_at&order=created_at.asc`)
    guardianOf = await dbRequest<any[]>(
      `guardians?email=eq.${q(user.email.toLowerCase())}&select=id,owner_email,status,user_id&order=created_at.desc&limit=50`,
    )
    const reqs = await dbRequest<any[]>(
      `recovery_requests?user_id=eq.${q(user.id)}&status=eq.open&select=*&order=created_at.desc&limit=1`,
    )
    if (reqs[0]) {
      const approvals = await dbRequest<any[]>(`recovery_approvals?request_id=eq.${q(reqs[0].id)}&select=guardian_id`)
      const active = guardians.filter((g) => g.status === 'active').length
      recovery = {
        id: reqs[0].id,
        notBefore: reqs[0].not_before,
        approvals: approvals.length,
        needed: Math.min(2, active),
      }
    }
    // Recovery requests from people who named me as a guardian.
    const activeFor = guardianOf.filter((g) => g.status === 'active')
    if (activeFor.length) {
      const owners = activeFor.map((g) => q(g.user_id)).join(',')
      const open = await dbRequest<any[]>(`recovery_requests?user_id=in.(${owners})&status=eq.open&select=id,user_id,not_before`)
      for (const r of open) {
        const g = activeFor.find((x) => x.user_id === r.user_id)
        const done = await dbRequest<any[]>(`recovery_approvals?request_id=eq.${q(r.id)}&guardian_id=eq.${q(g.id)}&select=guardian_id`)
        toApprove.push({ id: r.id, ownerEmail: g.owner_email, notBefore: r.not_before, approved: done.length > 0 })
      }
    }
  } catch (err: any) {
    if (!missing(err)) throw err
  }

  return {
    setup,
    settings: {
      perTx: row.per_tx_limit,
      daily: row.daily_limit,
      trustedOnly: row.trusted_only,
      frozen: row.frozen,
      passkeyRequired: row.passkey_required,
      passkeyOver: row.passkey_over,
    },
    passkeys,
    guardians,
    guardianOf: guardianOf.map((g) => ({ id: g.id, ownerEmail: g.owner_email, status: g.status })),
    recovery,
    toApprove,
    // True once Circle Gas Station is switched on for the smart-account wallets.
    gasSponsored: process.env.GAS_SPONSORED === '1',
    accountType: process.env.CIRCLE_ACCOUNT_TYPE || 'SCA',
  }
})
